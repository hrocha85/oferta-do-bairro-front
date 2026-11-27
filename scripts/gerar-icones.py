# Gera os ícones PNG da PWA a partir do logo (casinha + R$) com Playwright
import asyncio, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), '../public')
def svg(size, pad):
    s = size; inner = s * (1 - 2*pad)
    return f'''<html><body style="margin:0"><div style="width:{s}px;height:{s}px;background:#F7861E;display:flex;align-items:center;justify-content:center;border-radius:{0 if pad else s*0.22}px">
<svg width="{inner}" height="{inner}" viewBox="0 0 32 32"><path d="M6 14 l10 -8 l10 8 v13 h-20z" fill="#fff"/><text x="16" y="25" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="10" fill="#0B2F6E">R$</text></svg></div></body></html>'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, size, pad, transp in [('pwa-192.png',192,0.06,True),('pwa-512.png',512,0.06,True),('pwa-maskable-512.png',512,0.18,False),('apple-touch-icon.png',180,0.1,False)]:
            pg = await b.new_page(viewport={'width':size,'height':size})
            html = svg(size, pad)
            if not transp: html = html.replace(f'border-radius:{0 if pad else size*0.22}px','border-radius:0')
            else: html = html.replace(f'border-radius:{0 if pad else size*0.22}px', f'border-radius:{size*0.22}px')
            await pg.set_content(html)
            await pg.screenshot(path=os.path.join(OUT,name), omit_background=transp)
        await b.close()
asyncio.run(main())
