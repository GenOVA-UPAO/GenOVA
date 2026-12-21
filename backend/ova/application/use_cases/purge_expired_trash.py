"""Caso de uso: vaciar la papelera de lo que lleva ahí más que el plazo de retención."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from ova.application.ports import OvaLifecycleRepository, ScormPackageCleaner


@dataclass(frozen=True, slots=True)
class PurgeExpiredTrash:
    """Sin purga, cada OVA olvidada en la papelera guardaba para siempre sus
    versiones, fases y zips. Se purga por lotes para no bloquear la base."""

    repo: OvaLifecycleRepository
    packages: ScormPackageCleaner

    def execute(self, now: datetime, retention_days: int, batch_size: int = 100) -> int:
        if retention_days <= 0:
            return 0
        cutoff = now - timedelta(days=retention_days)
        purged = 0
        while True:
            expired = self.repo.list_trashed_before(cutoff, batch_size)
            if not expired:
                return purged
            for ova in expired:
                self.repo.stage_permanent_delete(ova.id)
            self.repo.commit("purge_expired_trash")
            for ova in expired:
                self.packages.delete(ova.file_path, ova.storage_key)
                self.packages.delete_versions(ova.owner_id, ova.id)
            purged += len(expired)
            if len(expired) < batch_size:
                return purged
