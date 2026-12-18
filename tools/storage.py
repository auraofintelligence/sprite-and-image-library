"""Measure library size and screen images for review. Never writes image files."""
import argparse
import hashlib
import io
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUDGET = 1_000_000_000
WARN = 800_000_000
REPORT = ROOT / 'storage.json'


def tracked(ref):
    rows = subprocess.check_output(['git', 'ls-tree', '-rlz', ref], cwd=ROOT)
    for row in rows.split(b'\0'):
        if row:
            meta, path = row.split(b'\t', 1)
            if meta.split()[1] == b'blob':
                yield path.decode(), int(meta.split()[-1])


def describe(size):
    state = 'OVER BUDGET' if size >= BUDGET else 'WARNING' if size >= WARN else 'OK'
    return f'{state} | {size:,} bytes ({size / BUDGET:.1%} of 1 GB) | alert at {WARN:,} bytes'


def trial(raw, preview):
    from PIL import Image, ImageSequence
    with Image.open(io.BytesIO(raw)) as image:
        frames, durations = [], []
        for frame in ImageSequence.Iterator(image):
            frames.append(frame.convert('RGBA'))
            durations.append(frame.info.get('duration', 0))
        animated = len(frames) > 1
        options = {}
        if animated:
            options = dict(save_all=True, append_images=frames[1:], duration=durations,
                           loop=image.info.get('loop', 0), background=image.info.get('background', (0,0,0,0)))
        def encode(lossless):
            buf = io.BytesIO()
            frames[0].save(buf, format='WEBP', method=4, quality=80 if preview else 85,
                           lossless=lossless, exact=True, **options)
            buf.seek(0)
            with Image.open(buf) as test:
                if test.size != image.size or test.n_frames != len(frames):
                    return None
                if animated and test.info.get('loop') != options['loop']:
                    return None
                for i, candidate in enumerate(ImageSequence.Iterator(test)):
                    pixels = candidate.convert('RGBA')
                    if animated and candidate.info.get('duration') != durations[i]:
                        return None
                    if pixels.getchannel('A').tobytes() != frames[i].getchannel('A').tobytes():
                        return None
                    if lossless and pixels.tobytes() != frames[i].tobytes():
                        return None
            return len(buf.getbuffer())
        return dict(webp=encode(False), lossless=encode(True) if image.format=='PNG' else None)


def audit(workers):
    import PIL
    from PIL import features
    assets = json.loads((ROOT / 'catalog.json').read_text(encoding='utf8'))['assets']
    cache_path = ROOT / 'tools' / '__pycache__' / 'webp-trials.json'
    cache_path.parent.mkdir(exist_ok=True)
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    version = f'1-{PIL.__version__}-{features.version("webp")}'
    def check(job):
        asset, role = job
        raw = (ROOT / asset[role]).read_bytes()
        sha = hashlib.sha256(raw).hexdigest()
        if role == 'file' and sha != asset['sha256']:
            raise ValueError(asset['file'])
        key = f'{version}-{role}-{sha}'
        if key not in cache:
            cache[key] = trial(raw, role == 'preview')
        return asset['id'], role, len(raw), cache[key]
    result = dict(budget=BUDGET, warning=WARN, originals=0, previews=0, count=len(assets),
                  encoder=version, review=[])
    jobs = [(a, role) for a in assets for role in ('file','preview')]
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for uid, role, size, test in pool.map(check, jobs):
            preview = role == 'preview'
            result['previews' if preview else 'originals'] += size
            minimum = 20_000 if preview else 50_000
            def worth(n):
                return n is not None and size-n >= minimum and n <= 0.8*size
            mode = 'lossless' if worth(test['lossless']) else 'webp' if worth(test['webp']) else None
            if mode or size >= (100_000 if preview else 1_000_000) or test['webp'] is None:
                reason = mode or ('manual' if test['webp'] is None else 'large')
                result['review'].append(dict(id=uid, role=role, bytes=size, reason=reason,
                                             saving=size-test[mode] if mode else 0, **test))
    cache_path.write_text(json.dumps(cache))
    result['review'].sort(key=lambda r:(-r['saving'],-r['bytes'],r['id']))
    # Count tracked content plus new, non-ignored library files before staging.
    names = subprocess.check_output(['git','ls-files','-co','--exclude-standard','-z'],cwd=ROOT)
    sizes = 0
    for name in set(names.decode().split('\0')):
        path = ROOT/name
        if path == REPORT or not path.is_file():
            continue
        if path.name == '.gitignore' or path.suffix in ('.md','.html','.css','.json','.py','.js','.svg'):
            sizes += len(path.read_bytes().replace(b'\r\n',b'\n'))
        else:
            sizes += path.stat().st_size
    result['total'] = 0
    while True:
        body = (json.dumps(result, indent=2)+'\n').encode()
        total = sizes + len(body)
        if result['total'] == total:
            break
        result['total'] = total
    REPORT.write_bytes(body)
    print(f"Checked {len(jobs)} images. Flagged {len(result['review'])} for review.")
    print(describe(total))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--audit', action='store_true', help='Refresh storage.json with in-memory Pillow trials')
    parser.add_argument('--workers', type=int, default=5)
    parser.add_argument('--ref', default='HEAD', help='Measure committed files at this Git revision')
    args = parser.parse_args()
    if args.audit:
        audit(args.workers)
    else:
        print(describe(sum(size for _,size in tracked(args.ref))))
