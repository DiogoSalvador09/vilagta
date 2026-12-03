# Face-skin mask in the reference photo's pixel space (415x738 portrait; right half used, mirrored) for project.py.
# Kept inside the jaw-edge shadow and above the chin's underside, so neither is painted onto the model.
from PIL import Image,ImageDraw,ImageFilter
W,H=415,738; m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
cont=[(215,244),(232,239),(250,229),(300,231),(330,240),(338,262),(340,300),(338,340),(333,380),(325,415),(309,442),(288,463),(264,479),(238,486),(215,488)]
d.polygon(cont+[(2*215-x,y) for x,y in reversed(cont)],fill=255); m.filter(ImageFilter.GaussianBlur(6)).save('ref_mask.png')
