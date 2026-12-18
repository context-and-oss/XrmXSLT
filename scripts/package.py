"""Zip the load-unpacked trees and generate release metadata from their manifests."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
dist.mkdir(exist_ok=True)
version = json.loads((root / 'package.json').read_text())['version']
assets = {}
for browser in ('chrome', 'edge'):
    folder = root / '.output' / f'{browser}-mv3'
    manifest = json.loads((folder / 'manifest.json').read_text())
    if manifest['version_name'] != version or manifest['version'] != version.removesuffix('-dev'):
        raise ValueError('Manifest version mismatch')
    archive = dist / f'xrmxslt-{browser}-{version}.zip'
    with ZipFile(archive, 'w', ZIP_DEFLATED) as output:
        for file in sorted(folder.rglob('*')):
            if file.is_file():
                output.write(file, file.relative_to(folder))
    with ZipFile(archive) as packaged:
        required = {'manifest.json', 'LICENSE', 'third-party/LICENSE', 'third-party/LICENSE-xslt_extension',
                    manifest['action']['default_popup'], manifest['options_page'], 'popup/sites.js', *manifest['icons'].values(),
                    *manifest['content_scripts'][0]['js']}
        if not required.issubset(packaged.namelist()) or packaged.testzip():
            raise ValueError(f'Incomplete archive: {archive}')
    assets[browser] = archive.name
    print(archive.name)

pointer = dist / 'version.json'
pointer.unlink(missing_ok=True)
if not version.endswith('-dev'):
    account = os.environ['AZURE_STORAGE_ACCOUNT']
    container = os.environ['AZURE_STORAGE_CONTAINER']
    base = f'https://{account}.blob.core.windows.net/{container}/v{version}'
    metadata = {
        'version': manifest['version'],
        'downloadUrl': f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/releases/tag/v{version}",
        'artifacts': {browser: f'{base}/{name}' for browser, name in assets.items()},
        'releasedAt': datetime.now(timezone.utc).date().isoformat(),
        'notes': (Path(os.environ['RUNNER_TEMP']) / 'notes.md').read_text().strip(),
    }
    pointer.write_text(json.dumps(metadata, indent=2) + '\n')
