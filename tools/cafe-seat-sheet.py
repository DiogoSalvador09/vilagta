# Contact sheets of the café probe shots: one row per (terrace, sitter): side | front | 3/4.  python cafe-seat-sheet.py <tag>
import glob, os, re, sys
from PIL import Image, ImageDraw
D = 'C:/Users/diogo/projects/vila/data/cafe-seat'
tag = sys.argv[1]
rows = {}
for f in glob.glob(f'{D}/{tag}_T*_k*_*.png'):
    m = re.search(r'_T(\d+)_k(\d+)_(side|front|q34)\.png$', f)
    if m: rows.setdefault((int(m[1]), int(m[2])), {})[m[3]] = f
keys = sorted(rows)
W, H = 427, 267
for s in range(0, len(keys), 8):
    chunk = keys[s:s + 8]
    sheet = Image.new('RGB', (W * 3, H * len(chunk)), 'black')
    for r, k in enumerate(chunk):
        for c, v in enumerate(['side', 'front', 'q34']):
            if v in rows[k]: sheet.paste(Image.open(rows[k][v]).resize((W, H)), (c * W, r * H))
        ImageDraw.Draw(sheet).text((6, r * H + 4), f'T{k[0]} k{k[1]}', fill='yellow')
    sheet.save(f'{D}/sheet_{tag}_{s // 8:02d}.png')
print(len(keys), 'rows')
