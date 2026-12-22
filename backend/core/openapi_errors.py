"""Respuestas de error transversales en el esquema OpenAPI.

FastAPI solo documenta el código de éxito y el 422 de validación, pero toda la
API puede responder además:

- 400: `core.http_errors.data_error_handler` (valor que no encaja en su columna)
  y las reglas de negocio de cada caso de uso.
- 401 / 403: toda operación con sesión (las que el esquema marca con `security`,
  que FastAPI añade por el esquema Bearer/cookie de `get_current_user`).
- 404: toda operación con un identificador en la URL.
- 409: toda escritura con sesión (POST/PUT/PATCH/DELETE): duplicados, límites
  alcanzados, un trabajo que ya terminó… dependen del estado, no del esquema.

Sin esto el contrato no describía la API real: Schemathesis contaba más de cien
«códigos no documentados» y un cliente generado no sabía qué errores esperar.
Se añaden sobre el esquema ya generado, sin tocar cada router; lo que una ruta
ya documenta con `responses=` se respeta.
"""

from __future__ import annotations

from fastapi import FastAPI

ERROR_SCHEMA_NAME = "ErrorResponse"
_ERROR_REF = {"$ref": f"#/components/schemas/{ERROR_SCHEMA_NAME}"}

# Los dos sobres de error que usa la API: `{"detail": ...}` (HTTPException) y
# `{"error": ..., "message": ...}` (casos de uso y manejadores propios).
_ERROR_SCHEMA = {
    "title": ERROR_SCHEMA_NAME,
    "type": "object",
    "properties": {
        "detail": {"title": "Detail"},
        "error": {"title": "Error", "type": "string"},
        "message": {"title": "Message", "type": "string"},
    },
}

_DESCRIPTIONS = {
    400: "Petición inválida: un valor con formato incorrecto o una regla de negocio incumplida.",
    401: "Sin sesión válida.",
    403: "La sesión no tiene permiso para esta operación.",
    404: "El recurso no existe o no pertenece a la sesión.",
    409: "Conflicto con el estado actual del recurso.",
}

_WRITE_METHODS = {"post", "put", "patch", "delete"}
_HTTP_METHODS = {"get", "put", "post", "delete", "patch", "head", "options", "trace"}


def error_codes_for(path: str, method: str, operation: dict) -> list[int]:
    """Códigos de error que la operación puede devolver además de los que declara."""
    codes = [400]
    if operation.get("security"):
        codes += [401, 403]
    if "{" in path:
        codes.append(404)
    if operation.get("security") and method in _WRITE_METHODS:
        codes.append(409)
    return codes


def _error_response(code: int) -> dict:
    return {
        "description": _DESCRIPTIONS[code],
        "content": {"application/json": {"schema": _ERROR_REF}},
    }


def _accept_text_detail(components: dict) -> None:
    """Varios casos de uso responden 422 con `detail` de texto («Escribe un nombre
    para el perfil.»), no con la lista de errores de validación de pydantic."""
    validation = components.get("HTTPValidationError")
    if not validation:
        return
    detail = validation["properties"]["detail"]
    if "anyOf" in detail:
        return
    as_list = {key: detail.pop(key) for key in ("type", "items") if key in detail}
    detail["anyOf"] = [as_list, {"type": "string"}]


def add_error_responses(schema: dict) -> dict:
    components = schema.setdefault("components", {}).setdefault("schemas", {})
    components.setdefault(ERROR_SCHEMA_NAME, _ERROR_SCHEMA)
    _accept_text_detail(components)
    for path, path_item in schema.get("paths", {}).items():
        for method, operation in path_item.items():
            if method not in _HTTP_METHODS:
                continue
            responses = operation.setdefault("responses", {})
            for code in error_codes_for(path, method, operation):
                responses.setdefault(str(code), _error_response(code))
    return schema


def install_error_responses(app: FastAPI) -> None:
    """Envuelve `app.openapi` para que el esquema incluya los errores comunes."""
    build_schema = app.openapi

    def openapi() -> dict:
        if app.openapi_schema is None:
            app.openapi_schema = add_error_responses(build_schema())
        return app.openapi_schema

    app.openapi = openapi


_SPECIFIC = {
    400: "Petición inválida.",
    401: "Credenciales, ticket o sesión LTI inválidos.",
    403: "Acceso denegado (p. ej. cuenta bloqueada temporalmente tras varios intentos).",
    404: "El recurso no existe o no pertenece a la sesión.",
    409: "Conflicto con el estado actual del recurso.",
    503: "Servicio externo no configurado (p. ej. SMTP).",
}


def documented(*codes: int, media_type: str = "application/json") -> dict:
    """`responses=` para una ruta que devuelve códigos fuera de los comunes."""
    schema = _ERROR_REF if media_type == "application/json" else {"type": "string"}
    return {
        code: {"description": _SPECIFIC[code], "content": {media_type: {"schema": schema}}}
        for code in codes
    }
