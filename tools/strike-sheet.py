# Draw the strike candidates dumped by tools/bvh-strikes.mjs --dump as stick-figure contact sheets, to pick and name
# the moves: one row per candidate (6 moments around the hit, left to right), left limbs blue, right limbs red, the
# striking limb thick, seen three-quarter from the fighter's side (forward = right).
# Usage: py tools/strike-sheet.py strikes.json outDir [rowsPerSheet]
import json, sys, os, math
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 12
D = json.load(open(src, encoding='utf-8'))
J = {n: i for i, n in enumerate(D['joints'])}
BONES = [('Hips', 'Spine2', 'c'), ('Spine2', 'Neck', 'c'), ('Neck', 'Head', 'c'),
         ('Spine2', 'LeftArm', 'L'), ('LeftArm', 'LeftForeArm', 'L'), ('LeftForeArm', 'LeftHand', 'L'),
         ('Spine2', 'RightArm', 'R'), ('RightArm', 'RightForeArm', 'R'), ('RightForeArm', 'RightHand', 'R'),
         ('Hips', 'LeftUpLeg', 'L'), ('LeftUpLeg', 'LeftLeg', 'L'), ('LeftLeg', 'LeftFoot', 'L'), ('LeftFoot', 'LeftToe', 'L'),
         ('Hips', 'RightUpLeg', 'R'), ('RightUpLeg', 'RightLeg', 'R'), ('RightLeg', 'RightFoot', 'R'), ('RightFoot', 'RightToe', 'R')]
LIMB = {'LH': {'LeftArm', 'LeftForeArm', 'LeftHand'}, 'RH': {'RightArm', 'RightForeArm', 'RightHand'},
        'LF': {'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToe'}, 'RF': {'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToe'}}
CW, CH, LW = 150, 190, 230
A = math.radians(55)   # view: mostly from the side, a little from the front
def proj(p, ox, oy):
    x, y, z = p
    sx = z * math.sin(A) + x * math.cos(A)
    return ox + CW / 2 + sx * 70, oy + CH - 12 - y * 85
os.makedirs(out, exist_ok=True)
rows = D['rows']
for page in range(0, len(rows), per):
    R = rows[page:page + per]
    img = Image.new('RGB', (LW + CW * 6, CH * len(R)), (245, 245, 242))
    d = ImageDraw.Draw(img)
    for r, row in enumerate(R):
        oy = r * CH
        d.rectangle([0, oy, LW + CW * 6, oy + CH - 1], outline=(200, 200, 200))
        d.text((8, oy + 10), f"#{row['id']} {row['kind']}", fill=(0, 0, 0))
        d.text((8, oy + 30), f"{row['limb']}  {row['sp']} m/s", fill=(60, 60, 60))
        d.text((8, oy + 50), f"{row['f']}", fill=(90, 90, 90))
        d.text((8, oy + 70), f"@ {row['t']:.2f} s", fill=(90, 90, 90))
        hot = LIMB[row['limb']]
        for k, fr in enumerate(row['frames']):
            ox = LW + k * CW
            d.line([ox, oy + CH - 12, ox + CW, oy + CH - 12], fill=(170, 170, 170))
            if k == 3: d.rectangle([ox + 1, oy + 1, ox + CW - 2, oy + CH - 2], outline=(230, 120, 0))
            for a, b, side in BONES:
                pa, pb = fr[J[a]], fr[J[b]]
                if not pa or not pb: continue
                col = (40, 90, 220) if side == 'L' else (215, 50, 40) if side == 'R' else (40, 40, 40)
                w = 5 if (b in hot) else 2
                d.line([proj(pa, ox, oy), proj(pb, ox, oy)], fill=col, width=w)
            hx, hy = proj(fr[J['Head']], ox, oy)
            d.ellipse([hx - 7, hy - 7, hx + 7, hy + 7], outline=(40, 40, 40), width=2)
            d.text((ox + 4, oy + 4), f"{D['offs'][k]:+.2f}", fill=(120, 120, 120))
    img.save(os.path.join(out, f"strikes_{page // per + 1:02d}.png"))
print('sheets', math.ceil(len(rows) / per))
