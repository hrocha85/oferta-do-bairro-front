# Gera src/art/art.ts a partir das ilustrações SVG da Jéssica (telas/src/svg.py)
import sys, json, os, re
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../telas/src'))
from svg import *
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../telas/src'))
import telas
A = {
 'phoneIg': phone_ig(70), 'neighbors': neighbors(112),
 'storeOrange': storefront(120,100,O,sign='Boa Viz.'), 'storeGreen': storefront(120,100,'#5BB04E',sign='Sacolão'),
 'storeBlue': storefront(120,100,B,sign='Empório'), 'storeRed': storefront(120,100,'#E2483A',sign='3 Irmãos'),
 'storeOrangePlain': storefront(120,100,O,sign=''), 'storeGreenPlain': storefront(120,100,'#5BB04E',sign=''),
 'storeBluePlain': storefront(120,100,B,sign=''), 'storeRedPlain': storefront(120,100,'#E2483A',sign=''),
 'hortifruti': hortifruti(56), 'acougue': acougue(56), 'limpeza': limpeza(56), 'mercearia': mercearia(56),
 'rice': rice(64), 'banana': banana(60), 'coffeeSmall': coffee_small(64), 'coffee': coffee(200,170),
 'beans': beans(64), 'chicken': chicken(64), 'tomato': tomato(60),
 'communityCoffee': community_photo(140,96), 'communityBeans': community_photo(128,90,'R$ 6,49',1),
 'cameraTag': camera_tag(150,112), 'cameraTagSm': camera_tag(44,33), 'thumbs': thumbs(28), 'alert': alert_icon(28),
 'avatarLucia': avatar(80,B,'#E8E8E8',SK,BL), 'avatarAntonio': avatar(30,O,'#4A3222',SK2),
 'mapBg': telas.mapbg(),
}
for k in ['n1','n2','n3','n4','n5','b_star','b_eye','b_sun','b_radar','b_box']:
    A['medal_'+k] = medal(k,46,False); A['medalLocked_'+k] = medal(k,46,True)
def strip(s):  # remove width/height do <svg> raiz para escalar via CSS
    return re.sub(r'^<svg width="[^"]*" height="[^"]*"', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet"', s.strip())
icons = ['home','map','list','plus','user','search','gps','chat','phone','insta','globe','route','back','camera','gallery','check','clock','heart','shield','x','blur','filter']
I = {n: strip(ic(n,32,'currentColor')) for n in icons}
out = '// Gerado por scripts/gerar-arte.py — não editar à mão.\n'
out += 'export const art = ' + json.dumps({k: strip(v) for k,v in A.items()}, ensure_ascii=False, indent=0) + ' as const;\n'
out += 'export type ArtName = keyof typeof art;\n'
out += 'export const icons = ' + json.dumps(I, ensure_ascii=False, indent=0) + ' as const;\n'
out += 'export type IconName = keyof typeof icons;\n'
os.makedirs('src/art', exist_ok=True)
open('src/art/art.ts','w').write(out)
print(len(out))
