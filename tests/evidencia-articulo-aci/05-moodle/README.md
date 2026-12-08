# Importación de paquetes SCORM en Moodle

Fecha: 8 de diciembre de 2026 (UTC). Plataforma: sandbox oficial de Moodle 5.3 (https://sandbox.moodledemo.net), con el perfil de profesor.

Paquetes: los 3 primeros generados por la corrida 47966056096 del flujo «Medición de generación (LLM real)» (5 OVA, 55/55 comprobaciones estructurales superadas). Los .zip se guardan en el artefacto `medicion-generacion` de esa corrida, carpeta `paquetes/`.
https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47966056096

| OVA | Tema | Importación | Reproductor | Intento registrado |
|---|---|---|---|---|
| ova-01 | Modelo entidad-relación | Aceptado sin errores | Carga; muestra las 6 pestañas de recursos | Sí (intento 1) |
| ova-02 | Normalización hasta la tercera forma normal | Aceptado sin errores | Carga; muestra las 6 pestañas de recursos | Sí (intento 1) |
| ova-03 | Consultas SQL con JOIN | Aceptado sin errores | Carga; muestra las 6 pestañas de recursos | Sí (intento 1) |

Alcance: se comprobó que Moodle acepta el manifiesto, que el reproductor abre el contenido y que se crea un intento por actividad (informe básico de SCORM). No se recorrieron las seis pestañas de cada paquete ni se verificó el estado de finalización; la puntuación registrada es 0 porque los paquetes no informan calificación.

Capturas: `ova-0N-reproductor.jpg` (contenido en el reproductor de Moodle) y `ova-01-informe-intentos.jpg` (informe de intentos).
