"""Persistent project WAV files keyed by spoken text, voice and speed."""
import hashlib
import io
import json
import os
import re
import tempfile
import wave
from pathlib import Path
from qwen_style import pace, VOICE_REVISION
from qwen_voices import SPEAKERS

ROOT = Path(__file__).resolve().parent / 'audio'
VOICES = set(SPEAKERS)

def normalize_text(text):
    for term, spoken in [('qPCR', '荧光定量聚合酶链式反应'), ('ELISA', '酶联免疫吸附检测'), ('AI', '人工智能'), ('DON', '呕吐毒素'), ('ZEN', '玉米赤霉烯酮')]:
        text = re.sub(term, spoken, text, flags=re.IGNORECASE)
    return text.strip()

def path_for(text, voice, rate):
    # Do not mix older stochastic voices with the stable decoding profile.
    identity = [VOICE_REVISION, normalize_text(text), voice, pace(rate)]
    key = json.dumps(identity, ensure_ascii=False)
    return ROOT / voice.replace(':', '-') / (hashlib.sha256(key.encode()).hexdigest() + '.wav')

def read(text, voice, rate):
    path = path_for(text, voice, rate)
    try:
        audio = path.read_bytes()
        validate(audio)
        return audio
    except (OSError, EOFError, wave.Error, ValueError):
        return None

def validate(audio):
    with wave.open(io.BytesIO(audio)) as wav:
        if not wav.getnframes() or len(wav.readframes(wav.getnframes())) != wav.getnframes() * wav.getnchannels() * wav.getsampwidth():
            raise ValueError('Incomplete WAV')

def write(text, voice, rate, audio):
    validate(audio)
    path = path_for(text, voice, rate)
    path.parent.mkdir(parents=True, exist_ok=True)
    name = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, suffix='.tmp', delete=False) as temporary:
            name = temporary.name
            temporary.write(audio)
        os.replace(name, path)
    finally:
        if name and os.path.exists(name):
            os.unlink(name)
    return path

def has_voice(voice):
    return any((ROOT / voice.replace(':', '-')).glob('*.wav'))

def clear():
    """Remove generated speech only, never recurse into models or linked folders."""
    def linked(path):
        return path.is_symlink() or (hasattr(path, 'is_junction') and path.is_junction())
    if linked(ROOT):
        raise ValueError('Audio directory must not be a link')
    root = ROOT.resolve()
    candidates = []
    for voice in VOICES:
        directory = ROOT / voice.replace(':', '-')
        if linked(directory) or directory.resolve().parent != root:
            continue
        for path in directory.glob('*.wav'):
            if re.fullmatch(r'[0-9a-f]{64}\.wav', path.name) and not linked(path) and path.resolve().parent == directory.resolve():
                candidates.append(path)
    for name in ['defaults.json', 'defaults-all.json', 'files.json']:
        path = ROOT / name
        if path.is_file() and not linked(path) and path.resolve().parent == root:
            candidates.append(path)
    deleted = 0
    for path in candidates:
        path.unlink(missing_ok=True)
        if path.suffix == '.wav':
            deleted += 1
    return deleted
