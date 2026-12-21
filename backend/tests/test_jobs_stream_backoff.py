"""El SSE de progreso espacia las lecturas a la BD mientras nada cambia."""

from generation.jobs.jobs_stream import _MAX_POLL_SECONDS, _POLL_SECONDS, next_poll_delay


def test_un_cambio_vuelve_al_ritmo_rapido():
    assert next_poll_delay(_MAX_POLL_SECONDS, changed=True) == _POLL_SECONDS


def test_sin_cambios_la_espera_crece_hasta_el_tope():
    delay = _POLL_SECONDS
    seen = []
    for _ in range(10):
        delay = next_poll_delay(delay, changed=False)
        seen.append(delay)
    assert seen == sorted(seen)
    assert seen[0] > _POLL_SECONDS
    assert seen[-1] == _MAX_POLL_SECONDS
