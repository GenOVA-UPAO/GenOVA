"""Registro de tokens y duración de cada llamada al LLM.

Es la base para medir el costo (y estimar el consumo energético) por recurso y
por OVA: antes el `usage` de la respuesta del proveedor se descartaba.
"""

import structlog

logger = structlog.get_logger(__name__)


def _token_count(usage, field: str) -> int | None:
    value = getattr(usage, field, None)
    return value if isinstance(value, int) else None


def log_usage(provider: str, model_id: str, response, elapsed_s: float) -> None:
    usage = getattr(response, "usage", None)
    logger.info(
        "llm usage",
        provider=provider,
        model_id=model_id,
        prompt_tokens=_token_count(usage, "prompt_tokens"),
        completion_tokens=_token_count(usage, "completion_tokens"),
        duration_s=round(elapsed_s, 2),
    )
