# Downloads the 10 Rocketbox crowd avatars (Microsoft Rocketbox, MIT) used for the NPCs: each FBX and its body /
# head colour + normal maps and the opacity (lashes/hair cards) map, converted from 2048 TGA to 1024 JPG/PNG.
# Usage: py tools/fetch-rocketbox.py   (needs the GitHub CLI `gh` for the folder listings, and Pillow)
import io, json, os, subprocess, urllib.request
from PIL import Image

AVATARS = ['Female_Adult_01', 'Female_Adult_03', 'Female_Adult_11', 'Female_Adult_13', 'Female_Adult_15',
           'Male_Adult_01', 'Male_Adult_03', 'Male_Adult_04', 'Male_Adult_05', 'Male_Adult_16']
REPO = 'microsoft/Microsoft-Rocketbox'
RAW = 'https://raw.githubusercontent.com/' + REPO + '/master/Assets/Avatars/Adults/'
OUT = 'public/assets/chars/rocketbox/npc/'
os.makedirs(OUT + 'Textures', exist_ok=True)


def ls(path):
    r = subprocess.run(['gh', 'api', f'repos/{REPO}/contents/Assets/Avatars/Adults/{path}'], capture_output=True, text=True, check=True)
    return [e['name'] for e in json.loads(r.stdout)]


def get(url):
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


manifest = {}
for a in AVATARS:
    fbx = OUT + a + '.fbx'
    if not os.path.exists(fbx):
        open(fbx, 'wb').write(get(RAW + f'{a}/Export/{a}.fbx'))
    texs = ls(f'{a}/Textures')
    code = next(t.split('_')[0] for t in texs if t.endswith('_body_color.tga'))
    for part in ['body_color', 'body_normal', 'head_color', 'head_normal', 'opacity_color']:
        src = f'{code}_{part}.tga'
        if src not in texs:
            continue
        dst = OUT + 'Textures/' + src.replace('.tga', '.png' if part == 'opacity_color' else '.jpg')
        if os.path.exists(dst):
            continue
        im = Image.open(io.BytesIO(get(RAW + f'{a}/Textures/{src}')))
        im = im.resize((1024, 1024), Image.LANCZOS) if im.size[0] > 1024 else im
        if part == 'opacity_color':
            im.convert('RGBA').save(dst, optimize=True)
        else:
            im.convert('RGB').save(dst, quality=88)
    manifest[a] = code
    print(a, code, os.path.getsize(fbx) // 1024, 'KB fbx')
json.dump(manifest, open(OUT + 'manifest.json', 'w'), indent=1)
