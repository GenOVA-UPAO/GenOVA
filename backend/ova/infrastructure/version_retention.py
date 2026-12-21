"""Tope del historial de versiones de cada OVA."""

from __future__ import annotations

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from models import Ova, OvaVersion


def prune_version_history(db: Session, keep: int) -> int:
    """Borra las versiones inactivas más antiguas, dejando las `keep` más recientes.

    Cada guardado copia todas las fases (contenido completo) en una versión
    nueva, así que un OVA muy editado acumulaba cientos de copias. La versión
    activa y la que apunta el OVA nunca se tocan; sus fases y micro-versiones
    caen por ON DELETE CASCADE. `keep <= 0` desactiva el tope.
    """
    if keep <= 0:
        return 0
    ranked = (
        select(
            OvaVersion.id,
            func.row_number()
            .over(partition_by=OvaVersion.ova_id, order_by=OvaVersion.version_number.desc())
            .label("rank"),
        )
        .where(OvaVersion.is_active.is_(False))
        .subquery()
    )
    current = select(Ova.current_version_id).where(Ova.current_version_id.is_not(None))
    result = db.execute(
        delete(OvaVersion)
        .where(OvaVersion.id.in_(select(ranked.c.id).where(ranked.c.rank > keep)))
        .where(OvaVersion.id.not_in(current))
        .execution_options(synchronize_session=False)
    )
    db.commit()
    return result.rowcount or 0
