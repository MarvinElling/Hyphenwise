"""Assemble and verify Hyphenwise locally, without credentials or network access."""
from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ALLOW = Path("scripts/source-files.txt")
CODE = Path("spike/stufe-0")
FILES = ("appsscript.json", "Code.gs", "Sidebar.html")
NOTICES = ("LICENSE", "THIRD_PARTY_NOTICES.md")
SCOPE = {"documents.currentonly", "drive.file", "script.container.ui"}
UNSAFE = re.compile(rb"addon_dry_run[=]|https://(?:docs|drive)\.google\.com/(?:document|file|spreadsheets|presentation|drive)/(?:u/\d+/)?(?:d|folders)/[A-Za-z0-9_-]{20,}|"
                    rb"https://script\.google\.com/(?:u/\d+/)?home/projects/[A-Za-z0-9_-]{16,}|"
                    rb"(?i:[\"']?(?:client_secret|refresh_token|access_token|private_key|scriptId)[\"']?\s*[:=]\s*[\"']?[-\w./]{12,})|"
                    rb"-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|AIza[A-Za-z0-9_-]{35}|"
                    rb"(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{28,}|ya29\.[-a-zA-Z0-9_]{20,}")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return sha256(data).hexdigest()


def sources():
    files = (ROOT / ALLOW).read_text(encoding="utf-8").splitlines()
    require(files == sorted(set(files)) and ALLOW.as_posix() in files, "Unsorted or incomplete release manifest")
    paths = {}
    for rel in files:
        p = PurePosixPath(rel)
        require(not any(part.lower().startswith((".env",".clasp",".npmrc",".netrc",".ssh",".gnupg","credentials",
                       "client_secret","service-account","service_account","token.json",".git-credentials"))
                        for part in p.parts),"Blocked credentials filename")
        require(not p.is_absolute() and p.as_posix() == rel and re.fullmatch(r"[\w./-]+",rel) and
                not set(p.parts) & {"..", ".git", "dist", "node_modules", ".venv", "output", "__pycache__", "commits.json"}
                and p.suffix.lower() not in {".pem",".log",".gz",".zip",".env",".tsv",".deb"}, "Unsafe release path")
        f = ROOT / rel
        require(f.resolve() == f and f.is_file() and f.stat().st_size < 5_000_000, "Missing or nonregular file: "+rel)
        data = f.read_bytes()
        require(not UNSAFE.search(data), "Potential private data in "+rel)
        if p.suffix.lower() == ".docx":
            with zipfile.ZipFile(BytesIO(data)) as z:
                require(sum(item.file_size for item in z.infolist()) < 50_000_000, "Oversized test fixture")
                for item in z.infolist():
                    require(not UNSAFE.search(z.read(item)), "Potential private data in "+rel)
        paths[rel] = data
    # CI must exercise new code and tests, even when the allowlist has not been updated.
    for sub in ("src","addon","tools","tests","audit","data","rest","vendor/tex-hyphen","fixtures","runs"):
        for f in (ROOT / CODE / sub).rglob("*"):
            parts = f.relative_to(ROOT).parts
            if set(parts) & {"dist","__pycache__","commits.json"} or not f.is_file():
                continue
            require(f.relative_to(ROOT).as_posix() in paths,"Review new file: "+f.relative_to(ROOT).as_posix())
    for where in ("site",".github/workflows","scripts"):
        for f in (ROOT / where).rglob("*"):
            if f.is_file() and "__pycache__" not in f.parts:
                require(f.relative_to(ROOT).as_posix() in paths, "Review release input: "+f.name)
    for rel, data in paths.items():
        if rel.endswith(".md"):
            for url in re.findall(r"\]\(([^ )]+)",data.decode()):
                target=url.split("#")[0]
                if target and not target.startswith(("https://","http://","mailto:")):
                    local=(ROOT/rel).parent.joinpath(target).resolve().relative_to(ROOT).as_posix()
                    require(local in paths,"Missing local link in "+rel+": "+target)
    return paths


def archive(files):
    out = BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as z:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name, (1980,1,1,0,0,0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            z.writestr(info, data)
    with zipfile.ZipFile(out) as z:
        require(not z.testzip() and sorted(z.namelist()) == sorted(files),"Archive check failed")
    return out.getvalue()


def run(cwd, *args):
    print("+", *args[:3], flush=True)
    subprocess.run(args,cwd=cwd,check=True,env={**os.environ,"PYTHONDONTWRITEBYTECODE":"1"})


def assemble(files, test, tex):
    with TemporaryDirectory(prefix="hyphenwise-release-") as temp:
        base=Path(temp)
        for name,data in files.items():
            dest=base/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(data)
        src=base/CODE
        if test:
            run(base,sys.executable,"-B","scripts/test_release.py")
            run(src,sys.executable,"-B","audit/language/test_uk_print.py")
            run(src,"node","tools/build-patterns.js","--check")
            run(src,"node","tools/build-lexicon.js","--check")
            run(src,"node","--test",*[x.as_posix() for x in sorted(Path("tests",p.name) for p in (src/"tests").glob("*.test.js"))])
            run(src,"node","audit/quality.js")
            if tex:
                run(src,"node","audit/tex.js")
        dist=src/"addon/dist"
        require(not dist.exists(),"Test wrote to build output")
        run(src,"node","tools/build-addon.js","--release")
        require(set(p.name for p in dist.iterdir())==set(FILES),"Unexpected add-on files")
        addon={f:(dist/f).read_bytes() for f in FILES}
        manifest=json.loads(addon["appsscript.json"])
        scopes=manifest["oauthScopes"]
        require(set(scopes)=={"https://www.googleapis.com/auth/"+s for s in SCOPE} and len(scopes)==3 and
                manifest["exceptionLogging"]=="NONE","Scope or logging drift")
        require(b"var TEST_SOURCES_ = [];" in addon["Code.gs"] and
                b"var WORKSPACE_RELEASE_ = true;" in addon["Code.gs"] and
                b"const release = true;" in addon["Sidebar.html"],"Not a release build")
        require(not any(UNSAFE.search(v) for v in addon.values()),"Private data in add-on")
        for filename in NOTICES:
            addon[filename]=files[filename]
        web=base/"web"
        run(base,sys.executable,"-B","site/build.py",str(web))
        site={f.relative_to(web).as_posix():f.read_bytes() for f in web.rglob("*") if f.is_file()}
        for name,data in site.items():
            if name.endswith(".html"):
                for link in re.findall(r'(?:href|src)="(.*?)"',data.decode()):
                    require(link.startswith(("https://","#")) or link in site, "Missing site asset: "+link)
        return archive(addon),archive(site)


def main():
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true",help="Validate without writing archives")
    parser.add_argument("--tex",action="store_true",help="Compare the pattern interpreter against LuaTeX")
    parser.add_argument("--out",type=Path,help="New local directory for the candidate")
    args=parser.parse_args()
    require(not (args.out and args.check),"Use --check or --out")
    files=sources()
    version=files["VERSION"].decode().strip()
    require(re.fullmatch(r"\d+\.\d+\.\d+(?:-rc\.\d+)?",version),"Bad VERSION")
    output=args.out or ROOT/"output"/("hyphenwise-"+version)
    if not args.check:
        require(not output.exists(),"Choose a new --out directory. Existing files are never replaced.")
    first=assemble(files,True,args.tex)
    require(assemble(files,False,False)==first,"Non-reproducible build")
    result={f"hyphenwise-{version}-{part}.zip":data for part,data in zip(("source","addon","site"),(archive(files),*first))}
    sums="".join(digest(data)+"  "+name+"\n" for name,data in sorted(result.items()))
    if not args.check:
        output.mkdir(mode=0o700,parents=True,exist_ok=False)
        for name,data in result.items():
            (output/name).write_bytes(data)
            require((output/name).read_bytes()==data,"Write error")
        (output/"SHA256SUMS").write_bytes(sums.encode())
        print(output)
    print(sums,end="")


if __name__=="__main__":
    main()
