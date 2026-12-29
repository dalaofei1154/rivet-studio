"""Build the offline edition. Python 3.9+ with the standard library."""
import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LANG = ('en', 'zh', 'ja')
SCRIPTS = ('locales', 'locate', 'rig', 'actors', 'story', 'editor', 'record',
           'trial', 'cast', 'shots', 'theater', 'receipts', 'rs2', 'home', 'boot')


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def structured(path):
    return json.loads(read(path))


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def data(file, digest=None):
    path = (ROOT / file).resolve()
    if ROOT / 'media' not in path.parents:
        raise ValueError(file)
    mime = {'.flac': 'audio/flac', '.jpg': 'image/jpeg', '.png': 'image/png',
            '.webp': 'image/webp'}[path.suffix]
    raw = path.read_bytes()
    if digest and sha256(raw).hexdigest() != digest:
        raise ValueError('Check the audio hash for ' + file)
    return 'data:' + mime + ';base64,' + b64encode(raw).decode('ascii')


def bundle():
    cast = structured('media/cast.json')
    portraits = {k: data(f) for k, f in cast['art'].items()}
    faces = cast['faces']
    for item in faces:
        item['src'] = data(item.pop('file'))
    program = structured('media/program.json')
    voices = {v['id']: v for v in program['voices']}
    scenes = {s['id']: s for s in program['scenes']}
    inventory = structured('media/audio.json')
    audio = {a['file']: a for a in inventory}
    clips = []
    if (len(voices), len(scenes), len(faces), len(inventory), len(audio)) != (8, 10, 8, 720, 720):
        raise ValueError('Incomplete cast, scenes or audio')
    for scene, spec in scenes.items():
        lines = spec.pop('lines')
        if spec['pick'] not in voices or not 0 < spec['after'] < len(lines) or not 0 < spec['gap'] <= 5:
            raise ValueError(scene)
        for voice in voices:
            for lang in LANG:
                for i, line in enumerate(lines, 1):
                    file = f'media/audio/{voice}/{scene}/{lang}/{i:02}.flac'
                    entry = audio.pop(file)
                    clips.append(dict(scene=scene, voice=voice, lang=lang, index=i,
                                      text=line[lang], seconds=entry['frames'] / 24000,
                                      key=data(file, entry['sha256'])))
    if audio:
        raise ValueError('Unexpected audio files in manifest')
    print(len(clips), 'clips verified')
    return dict(art=portraits, stockFaces=faces,
                dailyPack=dict(voices=voices, scenes=scenes, clips=clips),
                phrases=structured('src/phrases.json'), labels=structured('src/labels.json'))


def build(output):
    content = read('src/page.html')
    for key in ('editor', 'home'):
        content = content.replace('<!--' + key + '-->', read('src/' + key + '.html'))
    content = content.replace('/*STYLE*/', read('src/theme.css') + '\n' + read('src/home.css'))
    js = ';\n'.join(read('src/' + name + '.js') for name in SCRIPTS)
    if '</script' in js.lower():
        raise ValueError('Unexpected script terminator')
    values = ''.join('const ' + k + '=' + pack(v) + ';\n' for k, v in bundle().items())
    html = content.replace('/*SCRIPT*/', values + js).encode()
    if len(html) >= 50_000_000:
        raise ValueError('Check release size')
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(html)
    print(output.name, len(html), 'bytes', sha256(html).hexdigest())


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--output', type=Path, required=True)
    build(cli.parse_args().output)

