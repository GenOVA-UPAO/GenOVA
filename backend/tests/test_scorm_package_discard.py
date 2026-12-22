"""El zip anterior de un OVA se borra solo cuando el cambio de puntero se confirma."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from ova.infrastructure import scorm_package_cleaner
from ova.infrastructure.scorm_package_cleaner import point_ova_to_package


@pytest.fixture
def deleted(monkeypatch):
    calls: list[tuple[str | None, str | None]] = []
    monkeypatch.setattr(
        scorm_package_cleaner.ProjectScormPackageCleaner,
        "delete",
        lambda _self, file_path, storage_key: calls.append((file_path, storage_key)),
    )
    return calls


@pytest.fixture
def session():
    with Session(create_engine("sqlite://")) as db:
        # Como en la app: la fila del OVA ya se leyó, la transacción está abierta.
        db.execute(text("select 1"))
        yield db


def _ova(storage_key=None, file_path=None):
    return SimpleNamespace(storage_key=storage_key, file_path=file_path)


def test_borra_el_zip_anterior_tras_el_commit(session, deleted):
    ova = _ova(storage_key="u/o_v1.zip")
    point_ova_to_package(session, ova, "u/o_v2.zip", None)

    assert ova.storage_key == "u/o_v2.zip"
    assert deleted == []  # aún no confirmado
    session.commit()
    assert deleted == [(None, "u/o_v1.zip")]


def test_rollback_conserva_el_zip_anterior(session, deleted):
    ova = _ova(file_path="/out/o_v1.zip")
    point_ova_to_package(session, ova, None, "/out/o_v2.zip")
    session.rollback()
    session.commit()
    assert deleted == []


def test_misma_clave_no_borra_nada(session, deleted):
    ova = _ova(storage_key="u/o_v3.zip")
    point_ova_to_package(session, ova, "u/o_v3.zip", None)
    session.commit()
    assert deleted == []


def test_pasar_de_disco_a_storage_borra_el_archivo_local(session, deleted):
    ova = _ova(file_path="/out/o_v1.zip")
    point_ova_to_package(session, ova, "u/o_v2.zip", None)
    session.commit()
    assert deleted == [("/out/o_v1.zip", None)]


def test_un_fallo_al_borrar_no_rompe_el_commit(session, monkeypatch):
    def boom(_self, file_path, storage_key):
        raise OSError("disk")

    monkeypatch.setattr(scorm_package_cleaner.ProjectScormPackageCleaner, "delete", boom)
    point_ova_to_package(session, _ova(storage_key="u/o_v1.zip"), "u/o_v2.zip", None)
    session.commit()
