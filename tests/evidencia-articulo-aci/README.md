# Evidencia del artículo (ACI): dónde está cada prueba, registro y métrica

Cada cifra del manuscrito se respalda con un archivo de esta carpeta o con una corrida de GitHub Actions del repositorio GenOVA-UPAO/GenOVA. Los registros de Actions expiran (aprox. 90 días); por eso los datos extraídos se guardan aquí.

| Elemento del artículo | Archivo en el repositorio | Corrida de Actions |
|---|---|---|
| Carga: configuración y percentiles agregados (5112 peticiones, 0 fallos) | `tests/evidencia-articulo-aci/01-carga/resumen-locust.txt` | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47740060606 |
| Carga: P90 por endpoint y compuerta RN-001 (3 etiquetas por encima de 278 ms) | `tests/evidencia-articulo-aci/01-carga/compuerta-rn001.txt` | misma corrida; código en `tests/load/locustfile.py` y `tests/load/check_thresholds.py` |
| Generación con LLM real: 30 OVA, 6 recursos, 11 comprobaciones SCORM, costo | `tests/evidencia-articulo-aci/02-generacion/informe.md` | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47762004942; código en `backend/scripts/medicion_generacion.py`, workflow `.github/workflows/medicion-generacion.yml`, pruebas en `backend/tests/test_medicion_generacion.py` |
| Accesibilidad: casos con violaciones antes y después | `tests/evidencia-articulo-aci/03-accesibilidad/antes-despues.md` | corridas 47745318480, 47745909642, 47750531883 y 47752218343; casos en `tests/a11y/` |
| Pruebas automatizadas por suite | `tests/evidencia-articulo-aci/04-pruebas/conteos-ci.md` | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47745318480 |

Nota: la corrida de carga 47740060606 figura como «failure» porque la compuerta RN-001 (P90 ≤ 278 ms por etiqueta) falló en 3 de 81 etiquetas; no hubo peticiones con error.
