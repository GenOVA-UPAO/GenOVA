"""Adaptador HTTP (driving) del dominio de subidas temporales."""

from __future__ import annotations

import uuid
from dataclasses import asdict

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from core.openapi_errors import documented
from models import Ova, User
from uploads.application.dto import IncomingFile
from uploads.container import UploadsUseCases, build_uploads, run_background_ingestion
from uploads.domain.errors import TooManyFiles, UploadError
from uploads.interface.http.responses import error_response

router = APIRouter()

# Cada lista de archivos es de su contexto: sin `ova_id`, la del formulario de
# crear OVA; con él, la del chat del editor de ese OVA.
_OVA_SCOPE = Query(
    default=None,
    description="OVA a cuya lista pertenecen los archivos (vacío = formulario de crear OVA).",
)


def _scope(ova_id: uuid.UUID | None) -> str | None:
    return str(ova_id) if ova_id else None


def validate_ova_scope(ova_id: uuid.UUID | None, user_id: uuid.UUID, db: Session) -> None:
    if ova_id is not None and db.execute(
        select(Ova.id).where(Ova.id == ova_id, Ova.user_id == user_id)
    ).scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="OVA no encontrada")


@router.get("/health", tags=["Health"], summary="Estado del módulo de subidas")
def uploads_health() -> dict[str, str]:
    return {"module": "uploads", "status": "ok"}


@router.get(
    "/temp",
    tags=["Documentos y RAG"],
    summary="Listar los documentos temporales subidos",
    responses=documented(404),
)
def list_temp_uploads(
    ova_id: uuid.UUID | None = _OVA_SCOPE,
    current_user: User = Depends(get_current_user),
    uc: UploadsUseCases = Depends(build_uploads),
    db: Session = Depends(get_db),
) -> dict[str, list[dict]]:
    validate_ova_scope(ova_id, current_user.id, db)
    items = uc.list_uploads.execute(str(current_user.id), _scope(ova_id))
    return {"items": [asdict(v) for v in items]}


# `def` y no `async def`: FastAPI lo ejecuta en el threadpool. El cuerpo es todo
# E/S síncrona (transacciones con SELECT ... FOR UPDATE, escritura a disco de
# hasta 20 MB por archivo); en el event loop congelaba los demás endpoints
# async, incluido el SSE de progreso de los jobs.
@router.post(
    "/temp",
    tags=["Documentos y RAG"],
    summary="Subir documentos temporales",
    responses=documented(404),
)
def upload_temp_files(
    background: BackgroundTasks,
    files: list[UploadFile] = File(default=[]),
    ova_id: uuid.UUID | None = _OVA_SCOPE,
    current_user: User = Depends(get_current_user),
    uc: UploadsUseCases = Depends(build_uploads),
    db: Session = Depends(get_db),
):
    validate_ova_scope(ova_id, current_user.id, db)
    # Los topes se comprueban ANTES de cargar nada en memoria: leer cada parte
    # entera (un archivo de GB o cientos de partes) tumbaba el proceso antes de
    # que el caso de uso pudiera rechazarla. Basta con max_bytes + 1 para que
    # el caso de uso detecte un archivo demasiado grande.
    limits = uc.upload_files.limits
    if len(files) > limits.max_files_per_request():
        return error_response(TooManyFiles(limits.max_files_per_request()))
    read_cap = limits.max_file_size_bytes() + 1
    incoming = [
        IncomingFile(
            filename=f.filename or "archivo",
            content_type=f.content_type or "",
            content=f.file.read(read_cap),
        )
        for f in files
    ]
    try:
        outcome = uc.upload_files.execute(str(current_user.id), incoming, _scope(ova_id))
    except UploadError as err:
        return error_response(err)
    if outcome.pending_ingestion:
        # Los archivos vuelven en `processing`; el cliente consulta la lista hasta
        # que pasan a indexed / failed / skipped.
        background.add_task(
            run_background_ingestion, str(current_user.id), list(outcome.pending_ingestion)
        )
    return {
        "items": [asdict(v) for v in outcome.items],
        "errors": [asdict(e) for e in outcome.errors],
        "max_files": outcome.max_files,
        "max_size_mb": outcome.max_size_mb,
    }


@router.delete(
    "/temp/{upload_id}", tags=["Documentos y RAG"], summary="Eliminar un documento temporal"
)
def delete_temp_upload(
    upload_id: str,
    current_user: User = Depends(get_current_user),
    uc: UploadsUseCases = Depends(build_uploads),
):
    try:
        uc.delete_upload.execute(upload_id, str(current_user.id))
    except UploadError as err:
        return error_response(err)
    return {"message": "Archivo temporal eliminado."}
