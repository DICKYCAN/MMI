from django.core.files.storage import Storage


class MemoryFileStorage(Storage):
    _files = {}

    @classmethod
    def clear(cls):
        cls._files = {}

    def _save(self, name, content):
        normalized_name = name.replace('\\', '/')
        if hasattr(content, 'seek'):
            content.seek(0)
        self.__class__._files[normalized_name] = content.read()
        return normalized_name

    def exists(self, name):
        return name.replace('\\', '/') in self.__class__._files

    def delete(self, name):
        self.__class__._files.pop(name.replace('\\', '/'), None)

    def url(self, name):
        return f"/media/{name.replace('\\', '/')}"
