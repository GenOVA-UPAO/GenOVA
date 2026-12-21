"""El historial de versiones de cada OVA tiene tope; la activa y la actual nunca se podan."""

import os
import sys
import uuid

os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "test-secret-0123456789-abcdef-ghijkl-32+")
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest  # noqa: E402
from sqlalchemy import create_engine, event, text  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from ova.infrastructure.version_retention import prune_version_history  # noqa: E402
from tests.test_ova_version_numbering import _DDL  # noqa: E402


@pytest.fixture
def session():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    # Como Postgres: borrar una versión arrastra sus fases (ON DELETE CASCADE).
    event.listen(engine, "connect", lambda conn, _: conn.execute("PRAGMA foreign_keys=ON"))
    with engine.begin() as conn:
        for stmt in _DDL.strip().split(";"):
            if stmt.strip():
                conn.execute(text(stmt))
    db = sessionmaker(bind=engine)()
    try:
        yield db
    finally:
        db.close()
        engine.dispose()


def _ova(db, versions: int, active: int, current: int | None = None) -> str:
    ova_id = str(uuid.uuid4())
    ids = {n: str(uuid.uuid4()) for n in range(1, versions + 1)}
    db.execute(
        text(
            "INSERT INTO ovas (id, user_id, title, current_version_id) VALUES (:id, 'u', 't', :cv)"
        ),
        {"id": ova_id, "cv": ids[current or active]},
    )
    for number, version_id in ids.items():
        db.execute(
            text(
                "INSERT INTO ova_versions (id, ova_id, version_number, is_active)"
                " VALUES (:id, :ova, :n, :active)"
            ),
            {"id": version_id, "ova": ova_id, "n": number, "active": number == active},
        )
        db.execute(
            text(
                "INSERT INTO ova_phases (id, version_id, phase_type, phase_order, content)"
                " VALUES (:id, :v, 'engage', 1, 'x')"
            ),
            {"id": str(uuid.uuid4()), "v": version_id},
        )
    db.commit()
    return ova_id


def _numbers(db, ova_id: str) -> list[int]:
    rows = db.execute(
        text("SELECT version_number FROM ova_versions WHERE ova_id = :ova"), {"ova": ova_id}
    ).scalars()
    return sorted(rows)


def test_conserva_las_mas_recientes_y_la_activa(session):
    ova = _ova(session, versions=8, active=8)
    other = _ova(session, versions=2, active=2)

    assert prune_version_history(session, keep=3) == 4

    assert _numbers(session, ova) == [5, 6, 7, 8]
    assert _numbers(session, other) == [1, 2]
    # Las fases de las versiones podadas se van con ellas.
    assert session.execute(text("SELECT count(*) FROM ova_phases")).scalar_one() == 6


def test_tras_revertir_conserva_la_activa_antigua(session):
    ova = _ova(session, versions=6, active=1)

    prune_version_history(session, keep=2)

    assert _numbers(session, ova) == [1, 5, 6]


def test_nunca_borra_la_version_a_la_que_apunta_el_ova(session):
    ova = _ova(session, versions=5, active=5, current=2)

    prune_version_history(session, keep=1)

    assert _numbers(session, ova) == [2, 4, 5]


def test_tope_cero_desactiva_la_poda(session):
    ova = _ova(session, versions=5, active=5)
    assert prune_version_history(session, keep=0) == 0
    assert _numbers(session, ova) == [1, 2, 3, 4, 5]
