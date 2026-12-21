"""`commit_or_500`: un dato inválido es un 400 del cliente, no un 500."""

from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException
from sqlalchemy.exc import DataError

from core.database import commit_or_500


def test_data_error_se_relanza_para_el_manejador_400():
    db = MagicMock()
    db.commit.side_effect = DataError("INSERT", {}, Exception("integer out of range"))

    with pytest.raises(DataError):
        commit_or_500(db, "test")

    db.rollback.assert_called_once()


def test_otro_error_sigue_siendo_500():
    db = MagicMock()
    db.commit.side_effect = RuntimeError("conexión perdida")

    with pytest.raises(HTTPException) as exc:
        commit_or_500(db, "test")

    assert exc.value.status_code == 500
    db.rollback.assert_called_once()
