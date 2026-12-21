"""GET /api/jobs/por-ovas: el progreso de varias OVAs en una sola petición."""

from __future__ import annotations

import uuid
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient

from auth.dependencies import get_current_user
from generation.container import build_generation
from generation.domain.errors import JobNotFound
from generation.jobs import jobs_router

USER = SimpleNamespace(id=uuid.uuid4())
WITH_JOB = str(uuid.uuid4())
WITHOUT_JOB = str(uuid.uuid4())


class _FindJobByOva:
    def __init__(self) -> None:
        self.calls: list[uuid.UUID] = []

    def execute(self, ova_id: uuid.UUID, user_id):
        self.calls.append(ova_id)
        if str(ova_id) != WITH_JOB:
            raise JobNotFound()
        return SimpleNamespace(
            as_dict=lambda: {
                "job_id": "j1",
                "ova_id": WITH_JOB,
                "status": "running",
                "resources": [],
            }
        )


def _client(finder: _FindJobByOva) -> TestClient:
    app = FastAPI()
    app.include_router(jobs_router.router, prefix="/api/jobs")
    app.dependency_overrides[get_current_user] = lambda: USER
    app.dependency_overrides[build_generation] = lambda: SimpleNamespace(find_job_by_ova=finder)
    return TestClient(app)


def test_devuelve_un_resultado_por_ova_en_una_peticion():
    finder = _FindJobByOva()
    response = _client(finder).get(
        "/api/jobs/por-ovas",
        params=[
            ("ova_ids", WITH_JOB),
            ("ova_ids", WITHOUT_JOB),
            ("ova_ids", "no-es-uuid"),
            ("ova_ids", WITH_JOB),
        ],
    )

    assert response.status_code == 200
    jobs = response.json()["jobs"]
    assert [(j["ova_id"], j["status"]) for j in jobs] == [
        (WITH_JOB, "running"),
        (WITHOUT_JOB, "none"),
        ("no-es-uuid", "none"),
    ]
    # Los repetidos y los ids inválidos no llegan a la base.
    assert len(finder.calls) == 2


def test_rechaza_listas_vacias_o_demasiado_largas():
    client = _client(_FindJobByOva())
    assert client.get("/api/jobs/por-ovas").status_code == 422
    too_many = [("ova_ids", str(uuid.uuid4())) for _ in range(51)]
    assert client.get("/api/jobs/por-ovas", params=too_many).status_code == 422
