# Junta original (esq.) e screenshot (dir.) em comparacao/<tela>.png, em 1/2 da escala @3x
import os, glob
from PIL import Image
base = os.path.dirname(__file__)
os.makedirs(os.path.join(base,'../comparacao'), exist_ok=True)
for f in sorted(glob.glob(os.path.join(base,'../screenshots/*.png'))):
    n = os.path.basename(f)
    a = Image.open(os.path.join(base,'../../telas',n)).convert('RGB'); b = Image.open(f).convert('RGB')
    w,h = 585,1266
    a=a.resize((w,h)); b=b.resize((w,h))
    o = Image.new('RGB',(w*2+20,h),'white'); o.paste(a,(0,0)); o.paste(b,(w+20,0))
    o.save(os.path.join(base,'../comparacao',n))
