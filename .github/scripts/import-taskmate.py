import os, re, zipfile, pathlib, stat, shutil, tempfile
name = os.environ.get('SOURCE_ZIP', '').strip()
if not name: raise SystemExit(0)
if not re.fullmatch(r'TM[0-9]+\.zip', name): raise SystemExit('Invalid source ZIP name')
root = pathlib.Path.cwd()
with zipfile.ZipFile(root / name) as z, tempfile.TemporaryDirectory() as tmp:
    dest = pathlib.Path(tmp)
    if sum(i.file_size for i in z.infolist()) > 200_000_000: raise SystemExit('Archive too large')
    for i in z.infolist():
        path = pathlib.PurePosixPath(i.filename)
        if path.is_absolute() or '..' in path.parts or '\\' in i.filename or stat.S_ISLNK(i.external_attr >> 16): raise SystemExit('Unsafe ZIP path')
        if not path.parts or path.parts[0] in ('.git', '.github', 'android', 'node_modules', 'www', 'apk-update.json'): continue
        if any(x.lower().endswith(('.jks','.keystore','.p12')) or x.startswith('.env') for x in path.parts): raise SystemExit('Private file in ZIP')
        z.extract(i, dest)
    for required in ('package.json','app.js','capacitor.config.json','scripts/prepare-web.mjs'):
        if not (dest / required).is_file(): raise SystemExit('Missing '+required)
    shutil.copytree(dest, root, dirs_exist_ok=True)
