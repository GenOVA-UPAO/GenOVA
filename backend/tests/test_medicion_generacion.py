"""Pruebas sin red del validador SCORM de la medición de generación."""

import io
import zipfile

from scorm import build_scorm_zip_bytes
from scripts.medicion_generacion import RESOURCES, scorm_checks


def _phases():
    return [
        {"type": r["phase_type"], "order": i, "content": "<p>x</p>", "title": r["phase_type"]}
        for i, r in enumerate(RESOURCES, 1)
    ]


def test_paquete_valido_cumple_todas_las_comprobaciones():
    checks = scorm_checks(build_scorm_zip_bytes(course_title="C", module_title="M", phases=_phases()))
    assert checks and all(checks.values())


def test_zip_invalido_se_reporta():
    assert scorm_checks(b"no es un zip") == {"zip_valido": False}


def test_falta_un_archivo_del_manifiesto():
    data = build_scorm_zip_bytes(course_title="C", module_title="M", phases=_phases())
    src = zipfile.ZipFile(io.BytesIO(data))
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as dst:
        for n in src.namelist():
            if n != "resources/app.js":
                dst.writestr(n, src.read(n))
    checks = scorm_checks(out.getvalue())
    assert checks["archivos_del_manifiesto_existen"] is False


def test_plantillas_de_script_no_cuentan_como_referencias_rotas():
    data = build_scorm_zip_bytes(course_title="C", module_title="M", phases=_phases())
    src = zipfile.ZipFile(io.BytesIO(data))
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as dst:
        for n in src.namelist():
            body = src.read(n)
            if n == "resources/recurso_1.html":
                body = body + b'<script>el.innerHTML = `<img src="${text(src)}">`</script>'
            dst.writestr(n, body)
    assert scorm_checks(out.getvalue())["referencias_locales_resueltas"] is True
