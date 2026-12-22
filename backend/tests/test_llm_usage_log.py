"""Cada llamada al LLM deja en el log sus tokens y su duración."""

from types import SimpleNamespace

import llm.usage_log as usage_log


def test_registra_tokens_y_duracion(monkeypatch):
    seen = {}
    monkeypatch.setattr(
        usage_log.logger, "info", lambda event, **kw: seen.update(event=event, **kw)
    )
    response = SimpleNamespace(usage=SimpleNamespace(prompt_tokens=120, completion_tokens=800))

    usage_log.log_usage("groq", "openai/gpt-oss-20b", response, 3.456)

    assert seen == {
        "event": "llm usage",
        "provider": "groq",
        "model_id": "openai/gpt-oss-20b",
        "prompt_tokens": 120,
        "completion_tokens": 800,
        "duration_s": 3.46,
    }


def test_sin_usage_no_falla(monkeypatch):
    seen = {}
    monkeypatch.setattr(usage_log.logger, "info", lambda event, **kw: seen.update(kw))

    usage_log.log_usage("openrouter", "x", SimpleNamespace(), 0.1)

    assert seen["prompt_tokens"] is None and seen["completion_tokens"] is None
