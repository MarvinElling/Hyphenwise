"""Exercise the release allowlist and archive builder using disposable inputs."""
import json
import stat
import unittest
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile

if __package__:
    from . import release
else:
    import release


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        override = patch.object(release, "ROOT", self.root)
        override.start()
        self.addCleanup(override.stop)
        self.manifest = self.root / release.ALLOW
        self.manifest.parent.mkdir(parents=True)

    def sources(self, *names):
        entries = sorted([release.ALLOW.as_posix(), *names])
        self.manifest.write_text("\n".join(entries) + "\n", encoding="utf-8")
        return release.sources()

    def test_manifest(self):
        manifest = release.ALLOW.as_posix()
        for entries in ([], ["a"], ["z", manifest], [manifest] * 2):
            with self.subTest(entries=entries), self.assertRaisesRegex(ValueError, "manifest"):
                self.manifest.write_text("\n".join(entries), encoding="utf-8")
                release.sources()

    def test_paths(self):
        for name in ("../file", "./file", "dir//file", "dir/../file", r"dir\file",
                     str(self.root / "file"), "output/data", "addon/dist/file", ".git/config",
                     "vendor/commits.json", "data.zip", "data.ZIP", "data.log", "key.pem", "key.PEM"):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "Unsafe release path"):
                self.sources(name)

    def test_credentials_by_name(self):
        for name in (".env.local", ".clasprc.json", ".clasp.json", ".npmrc", "Credentials.json",
                     "client_secret_1.json", "service-account.json", "token.json", ".ssh/key"):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "credentials filename"):
                self.sources("sample/" + name)

    def test_sensitive_contents(self):
        value = "x" * 40
        examples = [json.dumps({key: prefix + value}) for key, prefix in (
            ("refresh_token", "1/"), ("access_token", ""), ("client_secret", "GOCSPX-"), ("scriptId", ""))]
        examples += [prefix + value for prefix in (
            "https://docs.google.com/document/u/0/d/", "https://drive.google.com/drive/folders/",
            "https://script.google.com/home/projects/", "addon_dry_run" + "=", "ghp_", "AIza", "ya29.")]
        examples.append("-----BEGIN " + "PRIVATE KEY-----")
        for i, payload in enumerate(examples):
            with self.subTest(example=i):
                (self.root / "example.txt").write_text(payload, encoding="utf-8")
                with self.assertRaisesRegex(ValueError, "private data"):
                    self.sources("example.txt")

    def test_nonregular_and_oversized_inputs(self):
        (self.root / "data").mkdir()
        with (self.root / "data/large").open("wb") as stream:
            stream.truncate(5_000_000)
        for name in ("missing", "data", "data/large"):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "nonregular"):
                self.sources(name)

    def test_symlinks(self):
        directory = self.root / "data"
        directory.mkdir()
        (directory / "sample").write_bytes(b"synthetic")
        try:
            (self.root / "alias").symlink_to(directory, target_is_directory=True)
            (self.root / "link").symlink_to(directory / "sample")
        except (NotImplementedError, OSError) as exc:
            self.skipTest(str(exc))
        for name in ("link", "alias/sample"):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "nonregular"):
                self.sources(name)

    def test_compressed_inputs(self):
        file = self.root / "fixture.DOCX"
        file.write_bytes(b"invalid")
        with self.assertRaises((BadZipFile, ValueError)):
            self.sources(file.name)
        for part in ("word/document.xml", "word/_rels/document.xml.rels", "word/DOCUMENT.XML",
                     "word/_rels/document.xml.RELS", "word/media/attachment.txt"):
            with self.subTest(part=part):
                with ZipFile(file, "w", compression=ZIP_DEFLATED) as z:
                    z.writestr(part, "https://docs.google.com/document/d/" + "x" * 40)
                self.assertIsNone(release.UNSAFE.search(file.read_bytes()))
                with self.assertRaisesRegex(ValueError, "private data"):
                    self.sources(file.name)
        with ZipFile(file, "w", compression=ZIP_DEFLATED) as z:
            z.writestr("word/document.xml", "<document/>")
        self.assertEqual(self.sources(file.name)[file.name], file.read_bytes())

    def test_expanded_size_limit_across_parts(self):
        file = self.root / "large.docx"
        block = b"x" * 1_000_000
        with ZipFile(file, "w", compression=ZIP_DEFLATED, compresslevel=1) as z:
            for name in ("word/document.xml", "word/styles.xml"):
                with z.open(name, "w") as stream:
                    for _ in range(25):
                        stream.write(block)
        with self.assertRaisesRegex(ValueError, "Oversized test fixture"):
            self.sources(file.name)

    def test_unlisted_files(self):
        for folder in ("site", "scripts", ".github/workflows", release.CODE / "tests", release.CODE / "src"):
            with self.subTest(folder=folder):
                extra = self.root / folder / "new"
                extra.parent.mkdir(parents=True, exist_ok=True)
                extra.write_bytes(b"synthetic")
                with self.assertRaisesRegex(ValueError, "Review"):
                    self.sources()
                extra.unlink()

    def test_only_reviewed_files_and_links(self):
        (self.root / "README.md").write_bytes(b"[Help](guide.md#start)")
        (self.root / "guide.md").write_bytes(b"# Start")
        (self.root / "local-only").write_bytes(b"omitted")
        with self.assertRaisesRegex(ValueError, "Missing local link"):
            self.sources("README.md")
        files = self.sources("README.md", "guide.md")
        self.assertEqual(set(files), {"README.md", "guide.md", release.ALLOW.as_posix()})
        packed = release.archive(files)
        self.assertEqual(packed, release.archive(dict(reversed(list(files.items())))))
        with ZipFile(BytesIO(packed)) as z:
            self.assertEqual(z.namelist(), sorted(files))
            for entry in z.infolist():
                self.assertTrue(stat.S_ISREG(entry.external_attr >> 16))
                self.assertEqual(z.read(entry), files[entry.filename])


if __name__ == "__main__":
    unittest.main()
