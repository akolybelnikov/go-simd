"""Reject corrupt or unexpected release assets before executing any binary."""

import hashlib
from pathlib import Path
import runpy
import tarfile
import tempfile
import unittest
import zipfile


verify = runpy.run_path(str(Path(__file__).with_name("package-simdlab.py")))["verify"]


class ReleaseVerificationTests(unittest.TestCase):
    def checksum(self, archive: Path, name=None):
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        archive.with_name(archive.name + ".sha256").write_text(
            f"{digest}  {name or archive.name}\n", encoding="ascii",
        )

    def test_corrupt_archive_fails_before_extraction(self):
        with tempfile.TemporaryDirectory() as temporary:
            archive = Path(temporary) / "simdlab-windows-amd64.zip"
            archive.write_bytes(b"original")
            self.checksum(archive)
            archive.write_bytes(b"corrupt")
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                verify(archive.parent, "windows-amd64")

    def test_checksum_must_name_the_archive(self):
        with tempfile.TemporaryDirectory() as temporary:
            archive = Path(temporary) / "simdlab-windows-amd64.zip"
            archive.write_bytes(b"original")
            self.checksum(archive, "other.zip")
            with self.assertRaisesRegex(ValueError, "name exactly"):
                verify(archive.parent, "windows-amd64")

    def test_zip_rejects_unexpected_entries(self):
        with tempfile.TemporaryDirectory() as temporary:
            archive = Path(temporary) / "simdlab-windows-amd64.zip"
            with zipfile.ZipFile(archive, "w") as bundle:
                bundle.writestr("../unexpected", b"not an executable")
            self.checksum(archive)
            with self.assertRaisesRegex(ValueError, "Unexpected files"):
                verify(archive.parent, "windows-amd64")

    def test_tar_rejects_links(self):
        with tempfile.TemporaryDirectory() as temporary:
            archive = Path(temporary) / "simdlab-linux-amd64.tar.gz"
            with tarfile.open(archive, "w:gz") as bundle:
                for name in ("simdlab", "README.txt", "THIRD_PARTY_NOTICES.txt"):
                    entry = tarfile.TarInfo("simdlab-linux-amd64/" + name)
                    entry.type = tarfile.SYMTYPE
                    entry.linkname = "../unexpected"
                    bundle.addfile(entry)
            self.checksum(archive)
            with self.assertRaisesRegex(ValueError, "Unexpected files or links"):
                verify(archive.parent, "linux-amd64")


if __name__ == "__main__":
    unittest.main()
