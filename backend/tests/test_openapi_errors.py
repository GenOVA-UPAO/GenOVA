"""El contrato OpenAPI documenta los errores comunes de cada operación."""

from core.openapi_errors import add_error_responses, documented


def _schema():
    return {
        "paths": {
            "/api/health": {"get": {"responses": {"200": {}}}},
            "/api/ovas/{ova_id}": {
                "get": {"security": [{"HTTPBearer": []}], "responses": {"200": {}}},
                "parameters": [],
            },
            "/api/roles": {
                "post": {
                    "security": [{"HTTPBearer": []}],
                    "responses": {"201": {}, "400": {"description": "propio"}},
                }
            },
        },
        "components": {
            "schemas": {
                "HTTPValidationError": {
                    "properties": {
                        "detail": {"type": "array", "items": {"$ref": "#/x"}, "title": "Detail"}
                    }
                }
            }
        },
    }


def test_codigos_segun_sesion_e_identificador():
    paths = add_error_responses(_schema())["paths"]
    assert set(paths["/api/health"]["get"]["responses"]) == {"200", "400"}
    assert set(paths["/api/ovas/{ova_id}"]["get"]["responses"]) == {
        "200",
        "400",
        "401",
        "403",
        "404",
    }


def test_respeta_lo_que_la_ruta_ya_documenta():
    responses = add_error_responses(_schema())["paths"]["/api/roles"]["post"]["responses"]
    assert responses["400"] == {"description": "propio"}
    assert "404" not in responses
    assert "409" in responses  # escritura con sesión


def test_lectura_sin_409():
    responses = add_error_responses(_schema())["paths"]["/api/ovas/{ova_id}"]["get"]["responses"]
    assert "409" not in responses


def test_el_422_admite_detalle_de_texto():
    detail = add_error_responses(_schema())["components"]["schemas"]["HTTPValidationError"][
        "properties"
    ]["detail"]
    assert {"type": "string"} in detail["anyOf"]


def test_documented_usa_el_tipo_pedido():
    html = documented(401, media_type="text/html")[401]["content"]
    assert html == {"text/html": {"schema": {"type": "string"}}}
