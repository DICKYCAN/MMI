import logging


logger = logging.getLogger(__name__)


def delete_file_from_storage(file_field, label='file'):
    if not file_field:
        return
    try:
        storage = file_field.storage
        name = file_field.name
        if name:
            storage.delete(name)
    except Exception:
        logger.warning('Failed to delete %s from storage', label, exc_info=True)
