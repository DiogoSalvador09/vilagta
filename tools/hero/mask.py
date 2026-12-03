# Face-skin mask in the reference photo's pixel space (415x738 portrait; right half used, mirrored) for project.py.
from PIL import Image,ImageDraw,ImageFilter
W,H=415,738; m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
cont=[(215,244),(232,239),(250,229),(300,231),(332,240),(343,262),(348,300),(347,340),(343,380),(337,418),(320,447),(296,470),(270,486),(240,492),(215,493)]
d.polygon(cont+[(2*215-x,y) for x,y in reversed(cont)],fill=255); m.filter(ImageFilter.GaussianBlur(5)).save('ref_mask.png')
