"""Medición de la generación de OVA con LLM real: éxito, tiempo, costo y conformidad SCORM.

Uso (backend ya levantado con LLM_FAKE=0 y OPENROUTER_API_KEY real):

    python -m scripts.medicion_generacion --base-url http://localhost:8000 --n 30 --out-dir medicion-out

Genera N OVAs de seis recursos (cinco fases 5E más un segundo recurso de «explain»)
sobre temas de sistemas de gestión de bases de datos y registra, por OVA:
estado del trabajo, recursos completados, tiempo, gasto de la clave y las
comprobaciones estructurales del paquete SCORM 1.2. Escribe resultados.csv,
resultados.json e informe.md. Aborta si el gasto supera --budget-usd.
NUNCA imprime la clave.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import posixpath
import re
import sys
import time
import xml.etree.ElementTree as ET  # noqa: S405 - paquetes generados por la propia app
import zipfile
from pathlib import Path

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

from scripts.ova_e2e.client import ApiClient  # noqa: E402
from scripts.qa_llm_real import openrouter_usage, set_area  # noqa: E402

AREA = "Sistemas de gestión de bases de datos"
RESOURCES = [
    {"phase_type": "engage", "resource_type": "1"},
    {"phase_type": "explore", "resource_type": "2"},
    {"phase_type": "explain", "resource_type": "1"},
    {"phase_type": "explain", "resource_type": "3"},
    {"phase_type": "elaborate", "resource_type": "4"},
    {"phase_type": "evaluate", "resource_type": "5"},
]
TOPICS = [
    "Modelo entidad-relación", "Normalización hasta la tercera forma normal",
    "Consultas SQL con JOIN", "Subconsultas y consultas anidadas", "Funciones de agregación y GROUP BY",
    "Índices y su efecto en el rendimiento", "Transacciones y propiedades ACID", "Control de concurrencia y bloqueos",
    "Recuperación ante fallos y copias de seguridad", "Vistas y vistas materializadas",
    "Procedimientos almacenados y funciones", "Disparadores (triggers)", "Seguridad: roles y privilegios",
    "Optimización de consultas y planes de ejecución", "Álgebra relacional", "Integridad referencial y restricciones",
    "Particionamiento de tablas", "Replicación de bases de datos", "Bases de datos NoSQL frente a relacionales",
    "Diseño físico y almacenamiento", "Aislamiento de transacciones y anomalías", "Modelo relacional y claves",
    "Lenguaje de definición de datos (DDL)", "Lenguaje de manipulación de datos (DML)", "Cursores y SQL procedural",
    "Almacenes de datos y modelo dimensional", "Auditoría de bases de datos", "Migración y carga de datos (ETL)",
    "Bases de datos distribuidas", "Tablespaces y gestión del espacio",
]
_TERMINAL = {"done", "error", "interrupted", "canceled"}
_URL_ATTR = re.compile(r'(?:src|href)\s*=\s*"([^"#]+)"', re.I)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


PAQUETES: list[tuple[str, bytes]] = []  # (tema, zip) para importarlos en un LMS
ROTAS: list[str] = []  # diagnóstico: referencias locales que no existen en el paquete


def scorm_checks(data: bytes | None) -> dict[str, bool]:
    """Comprobaciones estructurales automáticas de un paquete SCORM 1.2."""
    names: set[str] = set()
    out: dict[str, bool] = {}
    try:
        zf = zipfile.ZipFile(io.BytesIO(data or b""))
        names = set(zf.namelist())
    except Exception:  # noqa: BLE001
        return {"zip_valido": False}
    out["zip_valido"] = True
    out["index_html"] = "index.html" in names
    try:
        root = ET.fromstring(zf.read("imsmanifest.xml"))  # noqa: S314
        out["manifiesto_bien_formado"] = True
    except Exception:  # noqa: BLE001
        out["manifiesto_bien_formado"] = False
        return out
    tags = {_local(e.tag): e for e in root.iter()}
    schema = tags.get("schema")
    version = tags.get("schemaversion")
    out["esquema_scorm_1_2"] = bool(
        schema is not None and version is not None and (schema.text or "").strip() == "ADL SCORM"
        and (version.text or "").strip() == "1.2"
    )
    orgs = next((e for e in root.iter() if _local(e.tag) == "organizations"), None)
    org_ids = {e.get("identifier") for e in root.iter() if _local(e.tag) == "organization"}
    out["organizacion_por_defecto"] = bool(orgs is not None and orgs.get("default") in org_ids)
    res = {e.get("identifier"): e for e in root.iter() if _local(e.tag) == "resource"}
    items = [e for e in root.iter() if _local(e.tag) == "item"]
    out["items_apuntan_a_recurso"] = bool(items) and all(i.get("identifierref") in res for i in items)
    out["recursos_con_href_existente"] = bool(res) and all((r.get("href") or "") in names for r in res.values())
    files = [f.get("href") for e in res.values() for f in e if _local(f.tag) == "file"]
    out["archivos_del_manifiesto_existen"] = bool(files) and all(f in names for f in files)
    out["recurso_sco"] = any(
        (v or "").lower() == "sco" for r in res.values() for k, v in r.attrib.items() if _local(k) == "scormtype"
    )
    html_names = [n for n in names if n.lower().endswith(".html")]
    broken = 0
    for n in html_names:
        text = zf.read(n).decode("utf-8", "ignore")
        for ref in _URL_ATTR.findall(text):
            if re.match(r"^(https?:|mailto:|data:|javascript:|//)", ref, re.I) or "${" in ref or "{{" in ref:
                continue  # URL externa o plantilla de script (no es una referencia de archivo)
            target = posixpath.normpath(posixpath.join(posixpath.dirname(n), ref.split("?")[0]))
            if target not in names:
                broken += 1
                if len(ROTAS) < 12:
                    ROTAS.append(f"{n} -> {ref[:80]}")
    out["referencias_locales_resueltas"] = broken == 0
    out["recursos_html_presentes"] = sum(1 for n in names if n.startswith("resources/recurso_")) >= len(RESOURCES)
    return out


def _con_reintentos(fn, intentos: int = 6):
    """Reintenta ante cortes de red transitorios; los errores de la API (4xx/5xx) suben tal cual."""
    import requests

    for k in range(intentos):
        try:
            return fn()
        except (requests.ConnectionError, requests.Timeout):
            if k == intentos - 1:
                raise
            time.sleep(5 * (k + 1))
    return None


def run_one(user: ApiClient, prompt: str, timeout_s: float) -> dict:
    t0 = time.monotonic()
    started = _con_reintentos(
        lambda: user.post(
            "/api/jobs",
            {"prompt": prompt, "resources": RESOURCES, "theme": {"color": "upao", "design": "upao"}},
        )
    )
    job_id = started["job_id"]
    while True:
        job = _con_reintentos(lambda: user.get(f"/api/jobs/{job_id}"))
        if job["status"] in _TERMINAL:
            break
        if time.monotonic() - t0 > timeout_s:
            job["status"] = "hung"
            break
        time.sleep(5)
    elapsed = time.monotonic() - t0
    done = sum(1 for r in job.get("resources", []) if r.get("status") == "done")
    ROTAS.clear()
    scorm = None
    if job.get("ova_id"):
        try:
            scorm = user.download(f"/api/ovas/{job['ova_id']}/scorm")
        except Exception:  # noqa: BLE001
            scorm = None
    if scorm:
        PAQUETES.append((prompt, scorm))
    return {
        "prompt": prompt,
        "status": job["status"],
        "recursos_done": done,
        "recursos_total": len(RESOURCES),
        "segundos": round(elapsed, 1),
        "exito": job["status"] == "done" and done == len(RESOURCES),
        "scorm": scorm_checks(scorm),
        "recursos_fallidos": [
            f"{r.get('phase_type')}:{r.get('resource_type')}={r.get('status')}"
            for r in job.get("resources", [])
            if r.get("status") != "done"
        ],
        "error": str(job.get("error") or "")[:200],
        "rotas": list(ROTAS),
    }


def summarize(rows: list[dict], spend: dict) -> str:
    n = len(rows)
    ok = sum(r["exito"] for r in rows)
    times = sorted(r["segundos"] for r in rows if r["exito"])
    mean = sum(times) / len(times) if times else float("nan")
    med = times[len(times) // 2] if times else float("nan")
    # Conformidad: sobre los OVAs con paquete descargado.
    pk = [r["scorm"] for r in rows if r["scorm"].get("zip_valido")]
    total_checks = sum(len(p) for p in pk)
    passed = sum(sum(p.values()) for p in pk)
    full = sum(all(p.values()) for p in pk)
    lines = ["# Medición de generación con LLM real", ""]
    lines += [f"OVAs solicitados: {n}; completos (6/6 recursos): {ok} ({100 * ok / n:.1f} %)"]
    lines += [f"Tiempo por OVA completo: media {mean:.0f} s, mediana {med:.0f} s"]
    if len(pk) < n:
        lines += [f"Paquetes SCORM no descargados o inválidos: {n - len(pk)}"]
    if pk:
        lines += [
            f"Paquetes SCORM descargados: {len(pk)}; comprobaciones superadas: {passed}/{total_checks} "
            f"({100 * passed / total_checks:.2f} %); paquetes con todas las comprobaciones: {full}/{len(pk)}"
        ]
    b, a = spend.get("before"), spend.get("after")
    if b is not None and a is not None:
        lines += [f"Gasto de la clave: US${a - b:.4f} (por OVA: US${(a - b) / n:.5f})"]
    else:
        lines += ["Gasto: no disponible."]
    if spend.get("aborted"):
        lines += ["**ABORTADA: se superó el tope de gasto.**"]
    lines += ["", "| # | Tema | Estado | Recursos | Segundos | SCORM | Fallos |", "|---|---|---|---|---|---|---|"]
    for i, r in enumerate(rows, 1):
        s = r["scorm"]
        lines.append(
            f"| {i} | {r['prompt']} | {r['status']} | {r['recursos_done']}/{r['recursos_total']} | "
            f"{r['segundos']} | {sum(s.values())}/{len(s)} | "
            f"{', '.join(k for k, v in s.items() if not v)} {' '.join(r.get('recursos_fallidos', []))} {r.get('error', '')} |"
        )
    for r in rows[:2]:
        if r.get("rotas"):
            lines += ["", f"Referencias rotas en «{r['prompt']}»:"] + [f"- {x}" for x in r["rotas"]]
    return "\n".join(lines) + "\n"


def main() -> int:  # pragma: no cover - requiere backend real
    ap = argparse.ArgumentParser(prog="scripts.medicion_generacion", description=__doc__)
    ap.add_argument("--base-url", default="http://localhost:8000")
    ap.add_argument("--out-dir", default="medicion-out")
    ap.add_argument("--n", type=int, default=30)
    ap.add_argument("--offset", type=int, default=0, help="índice del primer tema")
    ap.add_argument("--timeout-min", type=float, default=12.0)
    ap.add_argument("--budget-usd", type=float, default=0.25)
    ap.add_argument("--admin-email", default=os.getenv("QA_ADMIN_EMAIL", "admin@genova.ai"))
    ap.add_argument("--admin-password", default=os.getenv("QA_ADMIN_PASSWORD", "admin1234password"))
    ap.add_argument("--email", default=os.getenv("QA_USER_EMAIL", "user@genova.ai"))
    ap.add_argument("--password", default=os.getenv("QA_USER_PASSWORD", "user1234password"))
    args = ap.parse_args()

    key = os.getenv("OPENROUTER_API_KEY", "")
    spend: dict = {"before": openrouter_usage(key) if key else None}
    admin, user = ApiClient(args.base_url), ApiClient(args.base_url)
    admin.login(args.admin_email, args.admin_password)
    user.login(args.email, args.password)
    set_area(admin, AREA)

    rows: list[dict] = []
    topics = [TOPICS[(args.offset + i) % len(TOPICS)] for i in range(args.n)]
    for i, topic in enumerate(topics, 1):
        print(f"[{i}/{args.n}] {topic}", flush=True)
        rows.append(run_one(user, topic, args.timeout_min * 60))
        now = openrouter_usage(key) if key else None
        if now is not None and spend["before"] is not None and now - spend["before"] > args.budget_usd:
            spend["aborted"] = True
            print("[abortada] gasto sobre el tope", flush=True)
            break
    spend["after"] = openrouter_usage(key) if key else None

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    (out / "resultados.json").write_text(json.dumps({"rows": rows, "spend": spend}, ensure_ascii=False, indent=1), "utf-8")
    with (out / "resultados.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["tema", "estado", "recursos_done", "recursos_total", "segundos", "exito", "scorm_ok", "scorm_total"])
        for r in rows:
            w.writerow([r["prompt"], r["status"], r["recursos_done"], r["recursos_total"], r["segundos"],
                        int(r["exito"]), sum(r["scorm"].values()), len(r["scorm"])])
    paquetes = out / "paquetes"
    paquetes.mkdir(exist_ok=True)
    for i, (_tema, data) in enumerate(PAQUETES, 1):
        (paquetes / f"ova-{i:02d}.zip").write_bytes(data)
    report = summarize(rows, spend)
    (out / "informe.md").write_text(report, "utf-8")
    print(report)
    return 0  # el porcentaje de éxito es un dato, no un fallo del script


if __name__ == "__main__":
    raise SystemExit(main())
