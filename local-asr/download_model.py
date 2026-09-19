"""Explicit installation step; the recognition server never downloads files."""
import hashlib
import http.client
from pathlib import Path
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent / 'models' / 'paraformer-zh-small-onnx'
MODEL_SHA256 = '3ef6c19369b912f7caf3cef8e545c5ccd1a33d9d7ec792a46668dc41c4b229ec'
MODEL_URL = 'https://huggingface.co/OpenVoiceOS/paraformer-zh-small-onnx/resolve/e580070c6a895c525dd463f3ff6a35409a3bfbe2/'
UPSTREAM_URL = 'https://huggingface.co/csukuangfj/sherpa-onnx-paraformer-zh-small-2024-03-09/resolve/63ddc3cd0f2810b68289a7b3876e62ef5d53d6df/'

def download(name, url, checksum=None):
    target = ROOT / name
    if target.exists() and target.stat().st_size > 0 and (not checksum or hashlib.sha256(target.read_bytes()).hexdigest() == checksum):
        print('Already available:', name, flush=True)
        return
    temporary = target.with_suffix(target.suffix + '.part')
    sources = [url.replace('https://huggingface.co/', 'https://hf-mirror.com/'), url]
    for attempt in range(2):
        for source_url in sources:
            print(f'Downloading {name} (attempt {attempt + 1}/2): {source_url}', flush=True)
            try:
                with urllib.request.urlopen(source_url, timeout=30) as source, temporary.open('wb') as output:
                    expected = source.headers.get('Content-Length')
                    size = 0
                    while chunk := source.read(1024 * 1024):
                        output.write(chunk)
                        size += len(chunk)
                if not size or (expected is not None and size != int(expected)):
                    raise ValueError(f'Incomplete download: {name}')
                if checksum and hashlib.sha256(temporary.read_bytes()).hexdigest() != checksum:
                    raise ValueError(f'Checksum mismatch: {name}')
                temporary.replace(target)
                return
            except (OSError, ValueError, http.client.HTTPException) as error:
                temporary.unlink(missing_ok=True)
                print(f'Download failed: {error}', flush=True)
    raise RuntimeError(
        f'Unable to download {name}. Copy the complete folder '
        f'local-asr/models/paraformer-zh-small-onnx from a working computer to {ROOT}, '
        'then run setup.bat again. Existing verified files will be reused.'
    )

if __name__ == '__main__':
    ROOT.mkdir(parents=True, exist_ok=True)
    try:
        download('model_int8.onnx', MODEL_URL + 'model_int8.onnx', MODEL_SHA256)
        download('tokens.txt', UPSTREAM_URL + 'tokens.txt', '4b2d964e18b9cf139b473003b6698fb2ed9a2a5ec55b93daa677b28f578897aa')
        download('MODEL_CARD.md', MODEL_URL + 'README.md', '8852208e864dc61ea85cba68b67c54121d12e9517f88687c75f9847020f82fdb')
        download('test.wav', UPSTREAM_URL + 'test_wavs/0.wav', '668bf8df51a10027b84d5d8816a1ce11ae93545538dc05cfe2aa6811d399c250')
    except RuntimeError as error:
        print(f'ERROR: {error}', file=sys.stderr)
        sys.exit(1)
    print('Model ready:', ROOT)
