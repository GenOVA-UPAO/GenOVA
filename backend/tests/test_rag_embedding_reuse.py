"""La ingesta no vuelve a embeber texto que el usuario ya tiene embebido con el mismo modelo."""

from __future__ import annotations

from rag.application.use_cases.ingest_document import IngestDocument


class _Embedder:
    fingerprint = "gemini:text-embedding-004:768"

    def __init__(self) -> None:
        self.calls: list[list[str]] = []

    def embed_batch(self, chunks: list[str]) -> list[list[float]]:
        self.calls.append(list(chunks))
        return [[float(len(chunk))] for chunk in chunks]


class _Extractor:
    def __init__(self, text: str) -> None:
        self.text = text

    def detect_kind(self, filename: str) -> str:
        return "txt"

    def extract_text(self, storage_path: str, *, filename: str) -> str:
        return self.text


class _Store:
    def __init__(self, known: dict[str, list[float]] | None = None, fail: bool = False) -> None:
        self.known = known or {}
        self.fail = fail
        self.lookups: list[tuple[str, str]] = []
        self.inserted: dict = {}

    def known_embeddings(self, *, user_id, embedding_model, contents):
        self.lookups.append((user_id, embedding_model))
        if self.fail:
            raise RuntimeError("db caída")
        return {c: v for c, v in self.known.items() if c in contents}

    def insert_chunks(self, **kwargs) -> int:
        self.inserted = kwargs
        return len(kwargs["chunks"])


def _ingest(store: _Store, embedder: _Embedder, text: str) -> dict:
    return IngestDocument(embedder, store, _Extractor(text)).execute(
        user_id="u1", upload_id="up2", storage_path="/tmp/x.txt", filename="x.txt"
    )


def test_reutiliza_los_vectores_conocidos_y_embebe_solo_lo_nuevo():
    embedder = _Embedder()
    store = _Store(known={"Hola mundo.": [9.0]})

    with_known = "Hola mundo."
    result = _ingest(store, embedder, with_known)

    assert result["status"] == "indexed"
    assert embedder.calls == []
    assert store.inserted["embeddings"] == [[9.0]]
    assert store.lookups == [("u1", _Embedder.fingerprint)]


def test_sin_coincidencias_embebe_todo_como_antes():
    embedder = _Embedder()
    store = _Store()

    _ingest(store, embedder, "Un texto nuevo.")

    assert embedder.calls == [["Un texto nuevo."]]
    assert store.inserted["embeddings"] == [[15.0]]


def test_si_la_busqueda_falla_se_embebe_igual():
    embedder = _Embedder()
    result = _ingest(_Store(fail=True), embedder, "Otro texto.")

    assert result["status"] == "indexed"
    assert embedder.calls == [["Otro texto."]]


def test_sin_huella_de_modelo_no_reutiliza():
    embedder = _Embedder()
    embedder.fingerprint = None
    store = _Store(known={"Hola mundo.": [9.0]})

    _ingest(store, embedder, "Hola mundo.")

    assert store.lookups == []
    assert embedder.calls == [["Hola mundo."]]
