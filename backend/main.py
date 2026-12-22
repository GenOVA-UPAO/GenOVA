import asyncio
import importlib
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv

# Load .env before importing modules that read env vars at import time.
if not os.getenv("GENOVA_TESTING"):  # los tests no leen el .env del desarrollador
    load_dotenv()

import structlog
from fastapi import Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text
from sqlalchemy.exc import DataError

importlib.import_module("models")  # imported for side-effect of registering ORM models
from auth.dependencies import require_admin
from auth.interface.http.router import router as auth_router
from core.config import settings
from core.database import Base, engine
from core.env_check import check_env_credentials
from core.http_errors import data_error_handler
from core.http_middleware import ProcessTimeMiddleware, SecurityHeadersMiddleware
from core.input_guardrail import set_input_guardrail
from core.logging_setup import RequestContextMiddleware, configure_logging
from core.metrics import setup_metrics
from core.openapi_errors import install_error_responses
from core.openapi_ids import generate_operation_id
from core.openapi_tags import OPENAPI_TAGS
from core.rate_limit import limiter
from core.sentry_setup import init_sentry
from core.topic_area import set_topic_area_provider
from editor.interface.http import router as editor_router
from generation.infrastructure.guardrails_store import active_topic_area
from generation.infrastructure.input_guardrail import prompt_refusal
from generation.interface.http.admin_guardrails_router import public_router as topic_area_router
from generation.interface.http.admin_guardrails_router import router as guardrails_router
from generation.jobs.jobs_router import router as ova_jobs_router
from generation.jobs.jobs_stream import router as ova_jobs_stream_router
from llm.catalog.catalog_router import router as agents_router
from lti.interface.http.admin_router import router as lti_admin_router
from lti.interface.http.router import router as lti_router
from ova.interface.http.add_phase_router import router as ova_add_phase_router
from ova.interface.http.chat_router import router as ova_chat_router
from ova.interface.http.edit_router import router as ova_edit_router
from ova.interface.http.feedback_router import router as ova_feedback_router
from ova.interface.http.history_router import router as ova_history_router
from ova.interface.http.phase_version_router import router as ova_phase_version_router
from ova.interface.http.router import router as ova_router
from ova.interface.http.subelement_router import router as ova_subelement_router
from rag.interface.http.router import router as rag_router
from roles.interface.http.router import router as roles_router
from run_migrations import run_migrations
from scorm.interface.http.router import router as scorm_router
from seed import seed_db
from uploads.interface.http.router import router as uploads_router
from users.interface.http.admin_list_router import router as users_list_router
from users.interface.http.admin_nodes_config_router import router as nodes_config_router
from users.interface.http.admin_platform_settings_router import router as platform_settings_router
from users.interface.http.router import router as users_router

configure_logging(
    log_level=settings.log_level, env=settings.env, logfire_token=settings.logfire_token
)
logger = structlog.get_logger(__name__)

_IS_PROD = settings.env.lower() == "production"

# Error tracking opcional: solo se activa si SENTRY_DSN está configurado.
init_sentry()


def _background_rag_purge() -> None:
    try:
        from sqlalchemy.orm import Session

        from rag import purge_expired

        with Session(engine) as session:
            removed = purge_expired(session)
            if removed:
                logger.info("RAG chunks purgados en startup", count=removed)
    except Exception:
        logger.exception("RAG startup cleanup failed (continuing).")


def _background_auth_purge() -> None:
    try:
        from sqlalchemy.orm import Session

        from auth.infrastructure.cleanup import purge_expired_auth

        with Session(engine) as session:
            removed = purge_expired_auth(session)
            if removed:
                logger.info("Auth tokens purgados en startup", count=removed)
    except Exception:
        logger.exception("Auth startup cleanup failed (continuing).")


def _lti_purge_once() -> None:
    try:
        from sqlalchemy.orm import Session

        from lti.infrastructure.cleanup import purge_expired_lti

        with Session(engine) as session:
            removed = purge_expired_lti(session)
            if any(removed.values()):
                logger.info("Artefactos LTI caducados purgados", **removed)
    except Exception:
        logger.exception("LTI cleanup failed (continuing).")


def _ova_retention_once() -> None:
    try:
        from sqlalchemy.orm import Session

        from ova.container import prune_version_history, purge_expired_trash

        with Session(engine) as session:
            removed = purge_expired_trash(session)
            if removed:
                logger.info("OVAs caducadas en la papelera purgadas", count=removed)
            pruned = prune_version_history(session)
            if pruned:
                logger.info("Versiones antiguas de OVAs podadas", count=pruned)
    except Exception:
        logger.exception("OVA retention cleanup failed (continuing).")


async def _periodic_maintenance() -> None:
    # Al arrancar y luego cada LTI_PURGE_INTERVAL_HOURS (6 por defecto). Antes los
    # chunks RAG caducados solo se purgaban al arrancar, y la papelera y el
    # historial de versiones nunca: entre deploys crecían sin límite. Los states/launches LTI crecen con cada lanzamiento.
    try:
        hours = max(0.1, float(os.getenv("LTI_PURGE_INTERVAL_HOURS", "6")))
    except ValueError:
        hours = 6.0
    while True:
        for purge in (_lti_purge_once, _background_rag_purge, _ova_retention_once):
            await asyncio.to_thread(purge)
        await asyncio.sleep(hours * 3600)


def _background_regen_recovery() -> None:
    # Regeneraciones cuyo ejecutor murió (latido caducado en regen_jobs): se
    # marcan interrumpidas y se libera el OVA. Las de otro proceso vivo no se tocan.
    try:
        from generation.regen.regen_jobs import recover_orphan_regen

        recover_orphan_regen()
    except Exception:
        logger.exception("Regen orphan recovery on startup failed (continuing).")


def _background_late_video_recovery() -> None:
    # Los videos tardíos se esperan en hilos en memoria: un reinicio los pierde
    # y el recurso se quedaría con el aviso «en preparación» para siempre.
    try:
        from generation.infrastructure.late_video import recover_late_videos

        recover_late_videos()
    except Exception:
        logger.exception("Late video recovery on startup failed (continuing).")


def _background_catalog_refresh() -> None:
    try:
        from sqlalchemy.orm import Session

        from llm.catalog.catalog_refresh import refresh_catalog

        with Session(engine) as session:
            refresh_catalog(session)
    except Exception:
        logger.exception("Catalog refresh on startup failed (continuing).")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Una clave mal pegada solo fallaba al usarla, sin nombrar la variable.
    check_env_credentials()
    run_migrations()
    Base.metadata.create_all(bind=engine)
    seed_db()
    # El sumidero de los videos tardíos va antes de cualquier generación.
    from generation.infrastructure.late_video import install_late_video

    install_late_video()
    asyncio.create_task(asyncio.to_thread(_background_auth_purge))
    asyncio.create_task(asyncio.to_thread(_background_regen_recovery))
    asyncio.create_task(asyncio.to_thread(_background_late_video_recovery))
    asyncio.create_task(asyncio.to_thread(_background_catalog_refresh))
    maintenance = asyncio.create_task(_periodic_maintenance())
    yield
    maintenance.cancel()


app = FastAPI(
    title="GENOVA Backend API",
    version="0.1.0",
    description=(
        "API de GenOVA: generación asistida por IA de Objetos Virtuales de Aprendizaje "
        "con exportación SCORM 1.2. La sesión se mantiene con la cookie httpOnly "
        "`genova_token` que devuelve `POST /api/auth/login`."
    ),
    openapi_tags=OPENAPI_TAGS,
    generate_unique_id_function=generate_operation_id,
    lifespan=lifespan,
    docs_url=None if _IS_PROD else "/docs",
    redoc_url=None if _IS_PROD else "/redoc",
    openapi_url=None if _IS_PROD else "/openapi.json",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
# Un identificador o valor con formato inválido es 400, no 500.
app.add_exception_handler(DataError, data_error_handler)

_env = settings.env.lower()
_extra = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
if _env == "production":
    if not _extra:
        raise RuntimeError(
            "CORS_ORIGINS must be set in production (comma-separated frontend origins)."
        )
    allowed_origins = _extra
else:
    allowed_origins = [
        "http://localhost",
        "http://localhost:80",
        "http://localhost:3000",
        "http://localhost:4173",
        "http://localhost:4200",
        # :4300 es la segunda instancia de Vite que las suites e2e/QA levantan
        # contra el backend determinista (LLM_FAKE=1).
        "http://localhost:4300",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:4173",
        "http://127.0.0.1:4200",
        "http://127.0.0.1:4300",
        *_extra,
    ]

app.add_middleware(ProcessTimeMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestContextMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "X-Requested-With"],
    max_age=86400,
)
logger.info("CORS origins configurados", origins=allowed_origins)

if setup_metrics(app):
    logger.info("Prometheus /metrics habilitado (requiere METRICS_TOKEN)")

from core.observability import init_langsmith, init_logfire

init_logfire(app, engine)
init_langsmith()

_HEALTH_CACHE = "public, max-age=10"


@app.get("/health", tags=["Health"], summary="Estado del servicio")
def health(response: Response) -> dict[str, str]:
    response.headers["Cache-Control"] = _HEALTH_CACHE
    return {"status": "ok"}


@app.get("/api/health", tags=["Health"], summary="Estado de la API")
def api_health(response: Response) -> dict[str, str]:
    response.headers["Cache-Control"] = _HEALTH_CACHE
    return {"status": "ok", "scope": "api"}


@app.get("/api/db/health", tags=["Health"], summary="Estado de la base de datos")
def db_health(response: Response) -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    response.headers["Cache-Control"] = _HEALTH_CACHE
    return {"status": "ok", "scope": "db"}


@app.post(
    "/api/admin/refresh-catalog",
    tags=["Admin · Plataforma"],
    summary="Refrescar el catálogo global de modelos",
)
@limiter.limit("2/minute")
def admin_refresh_catalog(
    request: Request,
    _admin: None = Depends(require_admin),
):
    from sqlalchemy.orm import Session

    from llm.catalog.catalog_refresh import get_catalog_entries, refresh_catalog

    try:
        with Session(engine) as session:
            refresh_catalog(session)
        return {"status": "ok", "entries": len(get_catalog_entries())}
    except Exception as exc:
        logger.exception("Admin catalog refresh failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No se pudo refrescar el catálogo.",
        ) from exc


# `llm` no puede importar `generation`: el área temática se le inyecta como proveedor.
set_topic_area_provider(active_topic_area)
# Ni el guardarraíl de entrada: las vistas previas de fase lo usan por `core`.
set_input_guardrail(prompt_refusal)
app.include_router(agents_router, prefix="/api/agents")
app.include_router(auth_router, prefix="/api/auth")
app.include_router(rag_router, prefix="/api/rag")
app.include_router(roles_router, prefix="/api/roles")
app.include_router(scorm_router, prefix="/api/scorm")
app.include_router(ova_router, prefix="/api/ovas")
app.include_router(ova_jobs_router, prefix="/api/jobs")
app.include_router(ova_jobs_stream_router, prefix="/api/jobs")
app.include_router(ova_history_router, prefix="/api/ovas")
app.include_router(ova_edit_router, prefix="/api/ovas")
# Chat también montado aquí: include anidado en edit_router a veces no aparece
# en el proceso que queda pegado a un socket zombie de :8000.
app.include_router(ova_chat_router, prefix="/api/ovas")
app.include_router(ova_feedback_router, prefix="/api/ovas")
app.include_router(ova_phase_version_router, prefix="/api/ovas")
app.include_router(editor_router, prefix="/api/ovas")
app.include_router(ova_add_phase_router, prefix="/api/ovas")
app.include_router(ova_subelement_router, prefix="/api/ovas")
app.include_router(users_router, prefix="/api/users")
# La colección `/api/users` se monta aquí porque su ruta es "" y FastAPI no
# admite prefijo y ruta vacíos en un include anidado.
app.include_router(users_list_router, prefix="/api/users")
app.include_router(uploads_router, prefix="/api/uploads")
app.include_router(platform_settings_router, prefix="/api/admin")
app.include_router(nodes_config_router, prefix="/api/admin")
app.include_router(guardrails_router, prefix="/api/admin")
app.include_router(topic_area_router, prefix="/api/config")
app.include_router(lti_admin_router, prefix="/api/admin")
# LTI 1.3: el LMS llama a /lti/* directamente (login OIDC, launch, JWKS, reproductor).
app.include_router(lti_router)

# Alias heredados: el recurso vivía en /api/ova (singular) y los trabajos colgaban
# de /api/ova/jobs. Se mantienen fuera del esquema para no romper clientes ya
# desplegados; se retiran cuando ninguno los use.
app.include_router(ova_router, prefix="/api/ova", include_in_schema=False)
app.include_router(editor_router, prefix="/api/ova", include_in_schema=False)
app.include_router(ova_jobs_router, prefix="/api/ova/jobs", include_in_schema=False)
app.include_router(ova_jobs_stream_router, prefix="/api/ova/jobs", include_in_schema=False)

# 400/401/403/404/409 comunes en el contrato OpenAPI (ver core/openapi_errors.py).
install_error_responses(app)
