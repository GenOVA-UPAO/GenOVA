"""Composition root de los casos de uso del agregado OVA."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

from fastapi import Depends
from sqlalchemy.orm import Session

from core.database import get_db
from ova.application.scorm_persist import persist_scorm_zip
from ova.application.use_cases import (
    AddPhase,
    BatchDeleteOvas,
    BatchMoveOvasToTrash,
    BatchRestoreOvas,
    CountTrashedOvas,
    DeleteOva,
    DownloadOva,
    DownloadOvaScorm,
    DuplicateOva,
    EditorChat,
    EditPhases,
    EditSubelement,
    EditView,
    ExportPackage,
    ExportScorm,
    ListOvas,
    ListTrashedOvas,
    PermanentlyDeleteOva,
    PhaseVersions,
    PurgeExpiredTrash,
    ResourceFeedbackUseCase,
    RestoreOva,
    SaveOva,
    UpdateOvaMetadata,
)
from ova.infrastructure.scorm_package_cleaner import ProjectScormPackageCleaner
from ova.infrastructure.sqlalchemy_activity_repository import SqlAlchemyResourceActivityRepository
from ova.infrastructure.sqlalchemy_catalog_repository import SqlAlchemyOvaCatalogRepository
from ova.infrastructure.sqlalchemy_chat_repository import SqlAlchemyChatRepository
from ova.infrastructure.sqlalchemy_creation_repository import SqlAlchemyOvaCreationRepository
from ova.infrastructure.sqlalchemy_editor_repository import SqlAlchemyOvaEditorRepository
from ova.infrastructure.sqlalchemy_feedback_repository import SqlAlchemyFeedbackRepository
from ova.infrastructure.sqlalchemy_lifecycle_repository import (
    SqlAlchemyOvaLifecycleRepository,
)
from ova.infrastructure.storage_packages import StoragePackageSource
from scorm import build_scorm_zip_bytes, get_export_format


def _engine_info(html: str) -> dict:
    from ova_engine.html import engine_info

    return engine_info(html)


@dataclass(frozen=True, slots=True)
class OvaUseCases:
    save_ova: SaveOva
    duplicate_ova: DuplicateOva
    edit_phases: EditPhases
    edit_subelement: EditSubelement
    add_phase: AddPhase
    edit_view: EditView
    export_scorm: ExportScorm
    export_package: ExportPackage
    editor_chat: EditorChat
    list_ovas: ListOvas
    download_ova: DownloadOva
    download_ova_scorm: DownloadOvaScorm
    phase_versions: PhaseVersions
    update_metadata: UpdateOvaMetadata
    delete_ova: DeleteOva
    count_trashed: CountTrashedOvas
    list_trashed: ListTrashedOvas
    restore_ova: RestoreOva
    permanently_delete_ova: PermanentlyDeleteOva
    batch_move_to_trash: BatchMoveOvasToTrash
    batch_restore: BatchRestoreOvas
    batch_permanently_delete: BatchDeleteOvas
    resource_feedback: ResourceFeedbackUseCase


def build_ova(db: Session = Depends(get_db)) -> OvaUseCases:
    lifecycle = SqlAlchemyOvaLifecycleRepository(db)
    creation = SqlAlchemyOvaCreationRepository(
        db, build_scorm_zip=build_scorm_zip_bytes, persist_scorm_zip=persist_scorm_zip
    )
    editor = SqlAlchemyOvaEditorRepository(db)
    catalog = SqlAlchemyOvaCatalogRepository(db)
    chat = SqlAlchemyChatRepository(db)
    packages = ProjectScormPackageCleaner()
    downloads = StoragePackageSource()
    export_scorm = ExportScorm(lifecycle, editor, downloads)
    return OvaUseCases(
        save_ova=SaveOva(
            creation,
            build_scorm_zip=build_scorm_zip_bytes,
            persist_scorm_zip=persist_scorm_zip,
        ),
        duplicate_ova=DuplicateOva(creation),
        edit_phases=EditPhases(editor),
        edit_subelement=EditSubelement(editor),
        add_phase=AddPhase(editor),
        edit_view=EditView(editor),
        export_scorm=export_scorm,
        export_package=ExportPackage(
            lifecycle,
            editor,
            export_scorm,
            get_export_format,
            SqlAlchemyResourceActivityRepository(db),
        ),
        editor_chat=EditorChat(editor, chat),
        list_ovas=ListOvas(catalog),
        download_ova=DownloadOva(lifecycle, downloads),
        download_ova_scorm=DownloadOvaScorm(lifecycle, downloads),
        phase_versions=PhaseVersions(editor),
        update_metadata=UpdateOvaMetadata(lifecycle),
        delete_ova=DeleteOva(lifecycle),
        count_trashed=CountTrashedOvas(lifecycle),
        list_trashed=ListTrashedOvas(lifecycle),
        restore_ova=RestoreOva(lifecycle),
        permanently_delete_ova=PermanentlyDeleteOva(lifecycle, packages),
        batch_move_to_trash=BatchMoveOvasToTrash(lifecycle),
        batch_restore=BatchRestoreOvas(lifecycle),
        batch_permanently_delete=BatchDeleteOvas(lifecycle, packages),
        resource_feedback=ResourceFeedbackUseCase(editor, SqlAlchemyFeedbackRepository(db), _engine_info),
    )


def purge_expired_trash(db: Session, now: datetime | None = None) -> int:
    """Borra para siempre lo que lleva en la papelera más de TRASH_RETENTION_DAYS."""
    from core.config import settings

    use_case = PurgeExpiredTrash(SqlAlchemyOvaLifecycleRepository(db), ProjectScormPackageCleaner())
    return use_case.execute(now or datetime.now(UTC), settings.trash_retention_days)


def prune_version_history(db: Session) -> int:
    """Aplica OVA_VERSION_HISTORY_LIMIT a todos los OVAs."""
    from core.config import settings
    from ova.infrastructure.version_retention import prune_version_history as prune

    return prune(db, settings.ova_version_history_limit)
