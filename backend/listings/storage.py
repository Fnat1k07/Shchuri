import uuid
from pathlib import PurePosixPath

import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible


@deconstructible
class CloudinaryMediaStorage(Storage):
    """
    Django storage backend for listing images in Cloudinary.
    """

    def _save(self, name, content):
        path = PurePosixPath(name)
        extension = path.suffix.lower().lstrip(".")
        folder = str(path.parent)

        unique_name = f"{path.stem}-{uuid.uuid4().hex[:12]}"

        public_id = (
            f"{folder}/{unique_name}"
            if folder != "."
            else unique_name
        )

        result = cloudinary.uploader.upload(
            content,
            public_id=public_id,
            overwrite=False,
            resource_type="image",
            use_filename=False,
            unique_filename=False,
        )

        return f"{result['public_id']}.{result['format']}"

    def _open(self, name, mode="rb"):
        raise NotImplementedError(
            "Cloudinary files are accessed through their URLs."
        )

    def exists(self, name):
        return False

    def url(self, name):
        if name.startswith(("http://", "https://")):
            return name

        path = PurePosixPath(name)
        public_id = str(path.with_suffix(""))
        extension = path.suffix.lstrip(".")

        url, _ = cloudinary_url(
            public_id,
            format=extension or None,
            secure=True,
        )

        return url

    def delete(self, name):
        path = PurePosixPath(name)
        public_id = str(path.with_suffix(""))

        cloudinary.uploader.destroy(
            public_id,
            resource_type="image",
        )
