import os
import uuid


def _normalized_extension(filename):
    _, ext = os.path.splitext(filename or '')
    return ext.lower() or '.bin'


def _instance_segment(value):
    if value in (None, ''):
        return uuid.uuid4().hex
    return str(value).replace('\\', '-').replace('/', '-')


def event_image_upload_to(instance, filename):
    extension = _normalized_extension(filename)
    event_segment = _instance_segment(getattr(instance, 'id_event', None))
    return f'events/images/{event_segment}/{uuid.uuid4().hex}{extension}'


def certification_cover_upload_to(instance, filename):
    extension = _normalized_extension(filename)
    program_segment = _instance_segment(getattr(instance, 'id_program', None))
    return f'certification/programs/{program_segment}/covers/{uuid.uuid4().hex}{extension}'
