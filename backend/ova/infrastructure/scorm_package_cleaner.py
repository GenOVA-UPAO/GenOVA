"""Limpieza tolerante de los paquetes SCORM: al purgar una OVA y al reemplazar su zip."""

from __future__ import annotations

import contextlib
import glob
import os
from typing import Any

import structlog
from sqlalchemy import event
from sqlalchemy.orm import Session

from storage import delete_prefix, delete_zip, is_configured

logger = structlog.get_logger(__name__)

# Paquetes a borrar cuando la transacción que los reemplaza se confirme.
_PENDING_DISCARDS = "genova_scorm_discards"

# Mismo directorio por defecto que la persistencia en disco (`ova/scorm_output`).
_DEFAULT_OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "scorm_output")


def delete_scorm_file(file_path: str | None) -> None:
    if file_path:
        with contextlib.suppress(FileNotFoundError):
            os.remove(file_path)


class ProjectScormPackageCleaner:
    def delete(self, file_path: str | None, storage_key: str | None) -> None:
        delete_scorm_file(file_path)
        if storage_key and is_configured():
            delete_zip(storage_key)

    def delete_versions(self, owner_id: str, ova_id: str) -> None:
        # Cada guardado, borrado o reversión sube `{owner}/{ova}_vN.zip` y solo el último
        # queda en la fila del OVA: sin esto, las versiones anteriores seguían almacenadas.
        name_prefix = f"{ova_id}_v"
        output_dir = os.getenv("OVA_OUTPUT_DIR") or _DEFAULT_OUTPUT_DIR
        for path in glob.glob(os.path.join(glob.escape(output_dir), f"{name_prefix}*.zip")):
            delete_scorm_file(path)
        if is_configured():
            delete_prefix(owner_id, name_prefix)


def point_ova_to_package(
    session: Session, ova: Any, storage_key: str | None, file_path: str | None
) -> None:
    """Apunta el OVA a su zip nuevo y borra el anterior cuando la transacción se confirme.

    Solo se lee el zip al que apunta la fila (descargas y exportación lo firman
    al pedirlo; revertir reconstruye el paquete), así que el anterior no sirve a
    nadie. Si la transacción se revierte, la fila sigue apuntando al anterior y
    no se borra nada. Cuando la clave no cambia (revertir a la misma versión,
    vídeo tardío) el zip ya se sobrescribió en su sitio.
    """
    previous_key = getattr(ova, "storage_key", None)
    previous_path = getattr(ova, "file_path", None)
    stale_key = previous_key if previous_key and previous_key != storage_key else None
    stale_path = previous_path if previous_path and previous_path != file_path else None
    ova.storage_key = storage_key
    ova.file_path = file_path
    if stale_key or stale_path:
        session.info.setdefault(_PENDING_DISCARDS, []).append((stale_path, stale_key))
        if not event.contains(session, "after_commit", _discard_after_commit):
            event.listen(session, "after_commit", _discard_after_commit)
            event.listen(session, "after_soft_rollback", _forget_discards)


def _discard_after_commit(session: Session) -> None:
    cleaner = ProjectScormPackageCleaner()
    for file_path, storage_key in session.info.pop(_PENDING_DISCARDS, []):
        try:
            cleaner.delete(file_path, storage_key)
        except Exception:  # noqa: BLE001 - un zip huérfano no debe tumbar el guardado
            logger.warning("scorm discard failed", storage_key=storage_key, file_path=file_path)


def _forget_discards(session: Session, _previous_transaction: object) -> None:
    session.info.pop(_PENDING_DISCARDS, None)
