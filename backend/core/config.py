"""Configuración central tipada y validada (pydantic-settings).

Reemplaza progresivamente los ``os.getenv`` dispersos. Por ahora cubre el núcleo
(auth, DB, CORS); el resto de módulos puede seguir usando ``os.getenv`` y coexisten.
``extra="ignore"`` evita que cualquier variable del ``.env`` no declarada aquí rompa
la carga. Importar ``settings`` valida al arranque (falla temprano si falta/está
mal una var crítica), igual que antes hacían security.py/database.py a mano.
"""

import os

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_WEAK_SECRETS = {"", "change-me", "changeme", "secret", "test"}
_REDIS_SCHEMES = ("redis://", "rediss://", "unix://")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None if os.getenv("GENOVA_TESTING") else ".env", extra="ignore", case_sensitive=False)

    # --- Entorno / Auth ---
    env: str = "dev"
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expires_minutes: int = 1440
    auth_accept_bearer: bool = True
    # P7 rollout cutoff: 2026-10-03 00:00 UTC. Legacy sessions may live at most
    # their original lifetime (30 days max). Set 0 to require aud immediately.
    jwt_legacy_issued_before: int = 1790985600
    # Exige verificar el correo antes de iniciar sesión. Desactivado por ahora
    # (el envío de correos no está disponible): el registro y el login funcionan
    # sin verificación. Pon EMAIL_VERIFICATION_ENABLED=1 para reactivarlo.
    email_verification_enabled: bool = False
    cors_origins: str = ""

    # --- Base de datos ---
    database_url: str = ""
    db_pool_size: int = 10
    db_max_overflow: int = 10
    db_connect_timeout: int = 10

    # --- Cola de jobs / cache (B2/B3) ---
    # REDIS_URL opcional: si está, la generación de OVA se encola en arq (worker
    # separado, durable) y el rate-limit pasa a estar respaldado en Redis. Sin él,
    # se cae al runner inline en thread y al rate-limit en memoria (dev/single-box).
    redis_url: str = ""
    # Concurrencia del worker arq (cuántos jobs en paralelo procesa un worker).
    arq_max_jobs: int = 4

    # --- Palancas de test (solo CI/carga; NUNCA activar en producción) ---
    # RATE_LIMIT_ENABLED=0 apaga SlowAPI globalmente (pruebas de carga, e2e masivos).
    rate_limit_enabled: bool = True
    # LLM_FAKE=1 sustituye la generación LLM por HTML determinista sin proveedores.
    llm_fake: bool = False
    # Grabar/reproducir las respuestas LLM de texto (llm.cassette): «record»
    # guarda cada llamada real en un cassette JSON; «replay» responde desde él
    # sin red ni claves (una llamada sin grabar es un error, nunca va al
    # proveedor). «off» (por defecto) no intercepta nada.
    llm_cassette_mode: str = "off"
    llm_cassette_dir: str = "tests/fixtures/llm_cassettes"
    # En replay, sin coincidencia exacta se prueba la siguiente entrada con la
    # misma forma (prompt retocado); STRICT=1 lo desactiva y exige el hash exacto.
    llm_cassette_strict: bool = False

    # --- Observabilidad / app ---
    log_level: str = "INFO"
    sentry_dsn: str = ""
    sentry_traces_sample_rate: float = 0.0
    metrics_enabled: bool = False
    # Bearer que exige /metrics (core.metrics). Vacío = /metrics responde 404.
    metrics_token: str = ""
    # B4 — Pydantic Logfire (tracing distribuido + token/cost tracking de LLM).
    # Opt-in: sin token no se instrumenta nada. `console=False` evita ruido en logs.
    logfire_token: str = ""
    # LangSmith (LangGraph traces). Opt-in: requiere API key + LANGSMITH_TRACING=1.
    # Server-only — nunca exponer en HTTP ni logs (R8).
    langsmith_api_key: str = ""
    langsmith_tracing: bool = False
    langsmith_project: str = "genova"
    # P6: prompts, outputs and private RAG content are excluded by default.
    telemetry_include_content: bool = False
    latency_threshold_ms: float = 278.0
    app_url: str = "https://genova.ai"
    frontend_url: str = "http://localhost:4200"

    # --- LTI 1.3 (GenOVA como herramienta dentro del LMS; ver lti/README.md) ---
    # URL pública del backend que ve el LMS (sin barra final), p. ej.
    # https://api.genova.upao.edu.pe. Vacía: se deduce de la petición.
    lti_tool_url: str = ""
    # Par RSA de la herramienta (PEM). Vacío: se genera y se guarda cifrado en
    # `lti_tool_keys`. Server-only — nunca exponer en HTTP ni logs.
    lti_private_key: str = ""
    lti_key_id: str = ""
    # Exigir que la cookie del state (SameSite=None; Secure) vuelva en /lti/launch.
    # Desactivar solo si el navegador del LMS bloquea cookies de terceros: el state
    # y el nonce siguen siendo de un solo uso en el servidor.
    lti_state_cookie_required: bool = True
    # Vida de la sesión LTI acotada (reproductor / selector de Deep Linking).
    lti_session_hours: int = 8

    # --- LLM (claves server-only + routing) ---
    llm_timeout_s: float = 120.0
    groq_api_key: str = ""
    openrouter_api_key: str = ""
    # Base de la API de OpenRouter. Cambiarla permite probar con un servidor
    # compatible en local (scripts/fake_openrouter) sin gastar crédito.
    openrouter_api_base: str = "https://openrouter.ai/api/v1"
    opencode_api_key: str = ""
    gemini_api_key: str = ""
    ova_enabled_llms: str = ""

    # --- Proveedores de imágenes ---
    hf_token: str = ""
    siliconflow_api_key: str = ""
    runware_api_key: str = ""
    falai_api_key: str = ""
    ova_max_generated_images: int = 2

    # --- RAG ---
    rag_embedder: str = "gemini"
    rag_disabled: str = ""
    rag_chunk_size: int = 800
    rag_chunk_overlap: int = 150
    rag_max_chunks_per_file: int = 100
    rag_top_k: int = 5
    rag_max_context_chars: int = 6000

    # --- Uploads ---
    upload_max_files: int = 5
    upload_max_file_size_mb: int = 20
    upload_temp_dir: str = ""

    # --- Retención ---
    # Días que una OVA pasa en la papelera antes de borrarse para siempre, con
    # sus versiones y zips. 0 la conserva indefinidamente.
    trash_retention_days: int = Field(default=30, ge=0)
    # Versiones anteriores que se conservan por OVA (además de la activa). Cada
    # guardado copia todas las fases; 0 = sin tope.
    ova_version_history_limit: int = Field(default=50, ge=0)

    # --- Generación OVA ---
    # Concurrencia del fan-out del motor work-pool (F2.1). 8 es la config con
    # la que corrió el benchmark v3 (6:21, 20/20, 0 fallos) — el default
    # previo (4) subestimaba su propio benchmark. El motor por fases (legacy,
    # ~30min/20 recursos) se eliminó tras el benchmark; work-pool es el único.
    ova_gen_concurrency: int = 8
    ova_refine: str = "1"
    ova_generation_duration_seconds: int = 14
    ova_output_dir: str = ""
    ova_pg_checkpoint: str = ""
    resource_max_attempts: int = 3
    job_heartbeat_seconds: int = 30
    ova_critic: str = "0"
    ova_reflection_rounds: int = 1
    ova_editor: str = "0"
    # Techo de reloj por recurso (generate + refine + repair). 90s: los recursos
    # sanos (24-60s) no se cortan; el bucle patológico de refine+repair sí.
    ova_resource_budget_s: float = 240.0
    # Video generado (tarea «Video» de /models, desactivada por defecto). Los
    # valores por defecto son los baratos: 4 s a 480p sin audio (~0,10-0,20 $
    # por video). Si el modelo no admite el valor pedido se usa el más cercano
    # que sí admite. Pasado el tope de espera, o si pesa más del máximo, el
    # recurso se queda con su guion, como sin video.
    ova_video_duration_s: int = 4
    ova_video_resolution: str = "480p"
    ova_video_aspect_ratio: str = "16:9"
    ova_video_timeout_s: float = 240.0
    ova_video_poll_s: float = 10.0
    ova_video_max_mb: float = 8.0
    # Video que sigue en marcha al agotar el tope: ya está pagado, así que se
    # sigue esperando en segundo plano hasta este tope adicional y se mete en el
    # recurso al llegar (mientras, el recurso lleva un aviso «en preparación»).
    ova_video_late_max_s: float = 900.0

    # --- Supabase Storage ---
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "scorm-packages"

    # --- Motor por plantillas (ova_engine) ---
    # 1 = los recursos con plantilla se generan como texto JSON + HTML determinista.
    ova_engine_templates: bool = True

    # --- SMTP ---
    smtp_host: str = ""
    smtp_port: int = 465
    smtp_user: str = ""
    smtp_password: str = ""

    @field_validator("jwt_secret")
    @classmethod
    def _strong_secret(cls, v: str) -> str:
        if v in _WEAK_SECRETS or len(v) < 16:
            raise ValueError(
                "JWT_SECRET debe ser un valor aleatorio fuerte (>=16 chars). "
                'Genera con: python -c "import secrets; print(secrets.token_urlsafe(48))"'
            )
        return v

    @field_validator("redis_url")
    @classmethod
    def _redis_dsn_or_empty(cls, v: str) -> str:
        """Un valor que no es una URL de Redis (p. ej. un secreto pegado en la variable
        equivocada en Render) tumbaba el arranque en SlowAPI y mandaba los jobs a una
        cola inexistente. Se ignora con un aviso: sin Redis la app funciona igual."""
        v = (v or "").strip()
        if v and not v.lower().startswith(_REDIS_SCHEMES):
            import structlog

            structlog.get_logger(__name__).warning(
                "REDIS_URL ignorada: no es una URL de Redis (redis://, rediss:// o unix://)"
            )
            return ""
        return v


settings = Settings()
