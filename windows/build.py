"""Build the portable Windows package with Python 3 and the Windows .NET Framework compiler."""
from hashlib import sha256
from pathlib import Path
import os
import re
import subprocess
import tempfile
import urllib.request
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BUILD = HERE / 'build'
SDK = '1.0.4402.50'
SDK_HASH = 'ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b'
VERSION = '3.1.14'
APP = 'Kuznitsa-Geroev'


def webview_sdk():
    name = f'microsoft.web.webview2.{SDK}.nupkg'
    package = BUILD / name
    if not package.exists():
        url = f'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/{SDK}/{name}'
        with urllib.request.urlopen(url, timeout=90) as response:
            data = response.read()
        if sha256(data).hexdigest() != SDK_HASH:
            raise ValueError('Unexpected WebView2 download')
        package.write_bytes(data)
    if sha256(package.read_bytes()).hexdigest() != SDK_HASH:
        raise ValueError('Corrupt WebView2 SDK')
    return package


def build():
    BUILD.mkdir(exist_ok=True)
    compiler = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    archive = BUILD / f'{APP}-{VERSION}-Windows-x64.zip'
    manifest = (ROOT / 'sw.js').read_text(encoding='utf-8').split('const files=[', 1)[1].split(']', 1)[0]
    files = ['index.html' if f == './' else f for f in re.findall("'([^']+)'", manifest)]
    if 'index.html' not in files or 'app.js' not in files or len(files) != len(set(files)):
        raise ValueError('Invalid offline manifest')
    if 'v' + VERSION not in (ROOT / 'index.html').read_text(encoding='utf-8'):
        raise ValueError('Web and desktop versions differ')

    with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
        out = Path(tmp)
        with zipfile.ZipFile(webview_sdk()) as sdk:
            for name in ['lib/net462/Microsoft.Web.WebView2.Core.dll',
                         'lib/net462/Microsoft.Web.WebView2.WinForms.dll',
                         'runtimes/win-x64/native/WebView2Loader.dll', 'LICENSE.txt', 'NOTICE.txt']:
                target = Path(name).name if name.endswith('.dll') else 'WebView2-' + name
                (out / target).write_bytes(sdk.read(name))
        subprocess.run([compiler, '/nologo', '/target:winexe', '/platform:x64', '/optimize+',
                        '/codepage:65001', '/out:' + APP + '.exe', '/win32icon:' + str(HERE / 'Forge.ico'),
                        '/win32manifest:' + str(HERE / 'Forge.manifest'),
                        '/r:Microsoft.Web.WebView2.Core.dll', '/r:Microsoft.Web.WebView2.WinForms.dll',
                        '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', str(HERE / 'Forge.cs')],
                       cwd=out, check=True)
        staging = out / 'release.zip'
        with zipfile.ZipFile(staging, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
            for path in sorted(out.iterdir()):
                if path != staging:
                    package.write(path, APP + '/' + path.name)
            for path in sorted(files):
                package.write(ROOT / path, APP + '/site/' + path)
            for path in sorted((ROOT / 'assets').glob('*-LICENSE.txt')):
                package.write(path, APP + '/site/assets/' + path.name)
            for name in ['SOURCES.md', 'OGL.md', 'ORC.md']:
                package.write(ROOT / name, APP + '/' + name)
            package.write(HERE / 'README.txt', APP + '/README.txt')
        staging.replace(archive)
    print(archive, sha256(archive.read_bytes()).hexdigest())


if __name__ == '__main__':
    build()
