"""Persistence helpers for the regen service: SCORM build/upload + error mark.

Kept apart from regen_service so the orchestration thread reads top-to-bottom.
"""

import os

import structlog
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.educational_metadata import metadata_from_ova
from models import Ova
from ova import ova_output_dir, point_ova_to_package

logger = structlog.get_logger(__name__)


def _build_and_persist(ova, ova_id, new_version, version_num, phases_data, db):
    """Build SCORM zip and persist to storage or disk."""
    from scorm import build_scorm_zip_bytes
    from storage import StorageError, is_configured, upload_zip

    zip_bytes = build_scorm_zip_bytes(
        course_title=ova.title,
        module_title="OVA Generado por GenOVA",
        phases=phases_data,
        metadata=metadata_from_ova(ova),
    )

    storage_key = None
    file_path = None

    if is_configured():
        try:
            storage_key = f"{ova.user_id}/{ova_id}_v{version_num}.zip"
            upload_zip(storage_key, zip_bytes)
        except StorageError:
            logger.warning("Supabase upload failed for regen; using disk", ova_id=ova_id)
            storage_key = None

    if not storage_key:
        output_dir = ova_output_dir()
        os.makedirs(output_dir, exist_ok=True)
        file_path = os.path.join(output_dir, f"{ova_id}_v{version_num}.zip")
        with open(file_path, "wb") as f:
            f.write(zip_bytes)

    ova.status = "listo"
    point_ova_to_package(db, ova, storage_key, file_path)
    ova.current_version_id = new_version.id
    db.commit()


def _mark_ova_error(db: Session, ova_id: str) -> None:
    """Set OVA status to error on regen failure."""
    try:
        ova = db.execute(select(Ova).where(Ova.id == ova_id)).scalar_one_or_none()
        if ova:
            ova.status = "error"
            db.commit()
    except Exception:
        # Best-effort status update; the regen failure is already surfaced to
        # the caller, so failing to mark it here is non-fatal and swallowed.
        pass


def _release_ova(db: Session, ova_id: str) -> None:
    """Devuelve a «listo» un OVA que la regeneración dejó en «generando» sin
    cambiar nada (ningún recurso salió): su versión actual sigue intacta."""
    try:
        ova = db.execute(select(Ova).where(Ova.id == ova_id)).scalar_one_or_none()
        if ova and ova.status == "generando":
            ova.status = "listo"
            db.commit()
    except Exception:
        # Igual que _mark_ova_error: el fallo ya se notificó en la fila del job;
        # si esto falla, la recuperación de huérfanas libera el OVA después.
        logger.exception("could not release ova after empty regen", ova_id=str(ova_id))
