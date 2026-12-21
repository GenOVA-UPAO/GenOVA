"""La papelera se vacía sola pasado el plazo de retención."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from ova.application.use_cases import PurgeExpiredTrash
from ova.domain.model import Ova

NOW = datetime(2026, 12, 21, tzinfo=UTC)


def _ova(ova_id: str, days_in_trash: int) -> Ova:
    return Ova(
        id=ova_id,
        owner_id="u1",
        title=ova_id,
        description=None,
        status="listo",
        file_path=None,
        storage_key=f"u1/{ova_id}_v2.zip",
        version_number=2,
        created_at=None,
        updated_at=None,
        deleted_at=NOW - timedelta(days=days_in_trash),
    )


class FakeRepo:
    def __init__(self, ovas: list[Ova]) -> None:
        self.ovas = {ova.id: ova for ova in ovas}
        self.staged: list[str] = []
        self.commits = 0

    def list_trashed_before(self, cutoff: datetime, limit: int) -> list[Ova]:
        expired = sorted(
            (o for o in self.ovas.values() if o.deleted_at < cutoff and o.id not in self.staged),
            key=lambda o: o.deleted_at,
        )
        return expired[:limit]

    def stage_permanent_delete(self, ova_id: str) -> None:
        self.staged.append(ova_id)

    def commit(self, operation: str) -> None:
        assert operation == "purge_expired_trash"
        self.commits += 1


class FakePackages:
    def __init__(self) -> None:
        self.deleted: list[str | None] = []
        self.versions: list[tuple[str, str]] = []

    def delete(self, file_path: str | None, storage_key: str | None) -> None:
        self.deleted.append(storage_key)

    def delete_versions(self, owner_id: str, ova_id: str) -> None:
        self.versions.append((owner_id, ova_id))


def test_purga_solo_lo_vencido_y_sus_paquetes():
    repo = FakeRepo([_ova("vieja", 45), _ova("reciente", 3)])
    packages = FakePackages()

    assert PurgeExpiredTrash(repo, packages).execute(NOW, retention_days=30) == 1

    assert repo.staged == ["vieja"]
    assert packages.deleted == ["u1/vieja_v2.zip"]
    assert packages.versions == [("u1", "vieja")]


def test_retencion_cero_no_borra_nada():
    repo = FakeRepo([_ova("vieja", 400)])
    assert PurgeExpiredTrash(repo, FakePackages()).execute(NOW, retention_days=0) == 0
    assert repo.staged == []


def test_purga_por_lotes_con_un_commit_por_lote():
    repo = FakeRepo([_ova(f"o{i}", 40 + i) for i in range(5)])

    purged = PurgeExpiredTrash(repo, FakePackages()).execute(NOW, retention_days=30, batch_size=2)

    assert purged == 5
    assert repo.commits == 3
