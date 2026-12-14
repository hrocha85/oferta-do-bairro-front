#!/usr/bin/env python3
"""Coletor público do Supermercado Varandas (Santos).

Fonte principal do Clube Varandas DARE: encarte "DARE ESPECIAL" anunciado na
listagem pública do Tiendeo (não acessa /Catalogos/, bloqueado pelo robots) e
cujas páginas de imagem estão no CDN público da ShopFully.

A Folheteria de https://www.supermercadovarandasonline.com.br/folheteria
exige o token de integração da empresa (POST /api/company-login, domínio
sicomprasafe.yourintegration.top). O robots.txt da loja bloqueia /api/.
Este script NÃO chama /api/, NÃO faz login e NÃO usa token.

A loja online (Sicompra) expõe preço, oferta e o campo preco_clube_vantagem
no HTML público de cada /produto/{id}/{slug}. Na prática, o preço do clube
costuma vir nulo no e-commerce; as promoções da loja virtual são preço de
oferta da internet (exclusivo para compra online, conforme o rodapé do site).

Uso (rotina diária 19h, com loja online):
  python3 scripts/coleta/varandas.py --saida <dir>/varandas.json --com-loja-online

A saída é uma lista compacta no formato de public/dados/ofertas.json
(id, mercadoIds das 6 lojas de Santos, coletadoEm com -03:00, primeiraVezEm,
campanha "DARE Especial" só no encarte do clube, precoClube/exigeClube/lojaOnline).
O resumo vai para stderr e para <stem>-resumo.json ao lado da saída.
"""

from __future__ import annotations

import argparse
import unicodedata
import json
import re
import ssl
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

UA = (
    "Mozilla/5.0 (compatible; OfertasDoBairro/1.0; "
    "+https://ofertadobairro.upbase.com.br) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
TZ = ZoneInfo("America/Sao_Paulo")
BASE_LOJA = "https://www.supermercadovarandasonline.com.br"
SITEMAP_INDEX = f"{BASE_LOJA}/sitemap.xml"
TIENDEO_LISTA = "https://www.tiendeo.com.br/ofertas-catalogos/supermercados-varandas"
SHOPFULLY_PAGES = "https://shopfully-publication-api.global.ssl.fastly.net/publication_pages/pt_br/{pub_id}/1"
SSL_CTX = ssl.create_default_context()

# Unidades do lançamento (Santos / São Vicente). Varandas só tem lojas em Santos.
LOJA = "Varandas Supermercados (Rede Litoral)"
CIDADES = ["Santos"]
MERCADO_IDS = [
    "varandas-campo-grande",
    "varandas-saboo",
    "varandas-alexandre-martins",
    "varandas-marape",
    "varandas-afonso-pena",
    "emporio-varandas-embare",
]
CLUBE = "Clube Daré"
CLUBE_OFICIAL = "Clube Varandas DARE"
COMO_ATIVAR = (
    "Para pagar o preço do clube, baixe o app Clube Varandas DARE "
    "(Google Play ou App Store), cadastre-se e identifique-se com o CPF no caixa. "
    "Ative os descontos em Meus Descontos no app: "
    "https://supermercadovarandas.com.br/appvarandas/"
)
OBS_ONLINE = (
    "Preço da loja online (https://www.supermercadovarandasonline.com.br): "
    "as ofertas da internet são exclusivas para compras pelo site, válidas na "
    "data de acesso e enquanto durarem os estoques."
)
OBS_CLUBE = (
    "Preço exclusivo para quem é do Clube Varandas DARE (Projeto DARE). " + COMO_ATIVAR
)
FONTE_ENCARTE = (
    "Encarte DARE ESPECIAL (Tiendeo/ShopFully, publicação pt_br_888969, "
    "válido 24/11/2026 a 31/12/2026) – "
    "https://www.tiendeo.com.br/ofertas-catalogos/supermercados-varandas"
)

# Encarte visualmente lido em 06/12/2026 (4 páginas; capa sem itens).
# preco = preço de gôndola do clube; cashback = valor de volta (sem preço de gôndola no encarte).
ENCARTE_DARE_888969: list[dict[str, Any]] = [
    {"produto": "Vinho espanhol Pata Negra", "marca": "Pata Negra", "unidade": "garrafa 750 ml", "precoClube": 44.90, "pagina": 2},
    {"produto": "Vinho italiano Lambrusco Villa Fabrizia", "marca": "Villa Fabrizia", "unidade": "garrafa 750 ml", "precoClube": 39.90, "pagina": 2},
    {"produto": "Vinho português Messias", "marca": "Messias", "unidade": "garrafa 750 ml", "precoClube": 49.90, "pagina": 2},
    {"produto": "Vinho português Vieira Campos", "marca": "Vieira Campos", "unidade": "garrafa 750 ml", "precoClube": 28.90, "pagina": 2},
    {"produto": "Vinho chileno frisante Frizz Fruity (Santa Carolina)", "marca": "Santa Carolina", "unidade": "garrafa 750 ml", "precoClube": 34.99, "pagina": 2, "chavePreco": "Frizz Fruity"},
    {"produto": "Vinho chileno reservado Santa Carolina", "marca": "Santa Carolina", "unidade": "garrafa 750 ml", "precoClube": 24.99, "pagina": 2, "chavePreco": "Santa Carolina"},
    {"produto": "Vinho chileno Armazém 1957", "marca": "Armazém 1957", "unidade": "garrafa 750 ml", "precoClube": 23.99, "pagina": 3},
    {"produto": "Vinho chileno Santa Angélica", "marca": "Santa Angélica", "unidade": "garrafa 750 ml", "precoClube": 24.90, "pagina": 3},
    {"produto": "Vinho chileno reserva Casillero del Diablo", "marca": "Casillero del Diablo", "unidade": "garrafa 750 ml", "precoClube": 45.99, "pagina": 3},
    {"produto": "Vinho português Casal Garcia", "marca": "Casal Garcia", "unidade": "garrafa 750 ml", "cashback": 5.00, "pagina": 3},
    {"produto": "Vinho português Pardalito", "marca": "Pardalito", "unidade": "garrafa 750 ml", "cashback": 10.00, "pagina": 3},
    {"produto": "Vinho chileno Kabbalah", "marca": "Kabbalah", "unidade": "garrafa 750 ml", "cashback": 20.00, "pagina": 3},
    {"produto": "Vinho chileno reserva Morandé Terrarum", "marca": "Morandé Terrarum", "unidade": "garrafa 750 ml", "cashback": 20.00, "pagina": 4},
    {"produto": "Vinho Pérgola", "marca": "Pérgola", "unidade": "garrafa 1 L", "precoClube": 27.90, "pagina": 4},
    {"produto": "Vinho bordô Manosso", "marca": "Manosso", "unidade": "garrafa 1 L", "precoClube": 23.90, "pagina": 4},
    {"produto": "Vinho San Tomé tinto", "marca": "San Tomé", "unidade": "garrafa 1 L", "precoClube": 19.98, "pagina": 4},
    {"produto": "Vinho Dom Bosco", "marca": "Dom Bosco", "unidade": "garrafa 750 ml", "precoClube": 13.99, "pagina": 4},
    {"produto": "Chopp de vinho Grambell", "marca": "Grambell", "unidade": "garrafa 600 ml", "precoClube": 9.98, "pagina": 4},
]

# URLs públicas da loja online para tentar o preço regular (vários tipos no encarte).
PRECOS_REGULARES_URLS: dict[str, list[str]] = {
    "Pata Negra": [f"{BASE_LOJA}/produto/78763/vinho-espanhol-pata-negra-oro-tempranillo-750-ml-marques-de-tomares"],
    "Villa Fabrizia": [],
    "Messias": [
        f"{BASE_LOJA}/produto/79216/vinho-portugues-messias-tinto-750-ml",
        f"{BASE_LOJA}/produto/79213/vinho-portugues-messias-bco-750-ml-mateus",
    ],
    "Vieira Campos": [
        f"{BASE_LOJA}/produto/220023/vinho-portugues-vieira-campos-tinto-750ml",
        f"{BASE_LOJA}/produto/296176/vinho-portvieira-campos-branco-750ml",
        f"{BASE_LOJA}/produto/296175/vinho-portvieira-campos-rose-750ml",
    ],
    "Santa Carolina": [
        f"{BASE_LOJA}/produto/78550/vinho-chileno-santa-carolina-reservado-cabernet-sauvignon-750-ml",
        f"{BASE_LOJA}/produto/78554/vinho-chileno-santa-carolina-reservado-merlot-750-ml",
    ],
    "Armazém 1957": [
        f"{BASE_LOJA}/produto/255267/vho-ch-armazem-1957-cabsau-750-ml",
        f"{BASE_LOJA}/produto/258099/vinho-chileno-armazem-1957-merlot-750-ml",
        f"{BASE_LOJA}/produto/258100/vho-ch-armazem-1957-carmenere-750-ml",
    ],
    "Santa Angélica": [
        f"{BASE_LOJA}/produto/272607/santa-angelica-cabernet-sauvignon",
        f"{BASE_LOJA}/produto/272608/vinho-santa-angelica-carmenere",
    ],
    "Casillero del Diablo": [
        f"{BASE_LOJA}/produto/75190/vinho-casillero-diablo-cabernet-suavignon-tinto-chileno-750ml-casillero-del-diablo",
        f"{BASE_LOJA}/produto/75201/vinho-casillero-del-diablo-carmenere-chileno-750ml",
        f"{BASE_LOJA}/produto/78414/vinho-casillero-del-diablo-merlot-chileno-750ml",
    ],
    "Casal Garcia": [
        f"{BASE_LOJA}/produto/77300/vinho-fino-tinto-seco-portugal-casal-garcia-750-ml",
        f"{BASE_LOJA}/produto/77302/vinho-casal-garcia-branco-portugues-750-ml",
        f"{BASE_LOJA}/produto/88670/vinho-portugues-casal-garcia-sweet-verde-750-ml",
    ],
    "Pardalito": [f"{BASE_LOJA}/produto/299832/vinho-port-pardalito-750ml-bca"],
    "Kabbalah": [
        f"{BASE_LOJA}/produto/294891/vinho-kabbalah-cabernet-sauvignon-750ml",
        f"{BASE_LOJA}/produto/294892/vinho-kabbalah-carmenere-750ml",
        f"{BASE_LOJA}/produto/294894/vinho-kabbalah-merlot-750ml",
    ],
    "Morandé Terrarum": [
        f"{BASE_LOJA}/produto/250374/vho-ch-res-moranda-terrarum-merlot-750ml",
        f"{BASE_LOJA}/produto/250377/vho-ch-res-moranda-terrarum-carmen-750ml",
    ],
    "Pérgola": [
        f"{BASE_LOJA}/produto/88667/vinho-pergola-tinto-suave-1l",
        f"{BASE_LOJA}/produto/89397/vinho-pergola-selecao-tinto-seco-1l",
    ],
    "Manosso": [f"{BASE_LOJA}/produto/78964/vinho-tinto-manosso-bordo-suave-1l"],
    "San Tomé": [f"{BASE_LOJA}/produto/79282/vinho-de-mesa-tinto-suave-santome-1-litro"],
    "Dom Bosco": [
        f"{BASE_LOJA}/produto/88631/vinho-de-mesa-tinto-suave-dom-bosco-bordo-750-ml",
        f"{BASE_LOJA}/produto/88629/vinho-dom-bosco-bordo-seco-750ml",
    ],
    "Grambell": [f"{BASE_LOJA}/produto/293666/chopp-de-vinho-grambell-600ml"],
}

# Frizz Fruity (Santa Carolina) — URL preenchida na hora se aparecer no sitemap.


def agora_iso() -> str:
    return datetime.now(TZ).replace(microsecond=0).isoformat()


def get(url: str, timeout: int = 25) -> tuple[int, bytes]:
    req = Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urlopen(req, timeout=timeout, context=SSL_CTX) as r:
            return r.status, r.read()
    except HTTPError as e:
        return e.code, e.read() if e.fp else b""
    except URLError as e:
        raise RuntimeError(f"falha ao abrir {url}: {e}") from e


def get_text(url: str, timeout: int = 25) -> tuple[int, str]:
    code, raw = get(url, timeout=timeout)
    return code, raw.decode("utf-8", "replace")


def num(v: Any) -> float | None:
    if v is None or v == "null" or v == "":
        return None
    try:
        return float(str(v).replace(",", "."))
    except ValueError:
        return None


def unescape_js(s: str) -> str:
    return (
        s.replace(r"\/", "/")
        .replace(r"\"", '"')
        .replace(r"\n", "\n")
    )


def _objeto_apos(html: str, ancora: str) -> str | None:
    i = html.find(ancora)
    if i < 0:
        return None
    j = html.find("{", i + len(ancora) - 1)
    if j < 0:
        return None
    depth = 0
    k = j
    while k < len(html):
        ch = html[k]
        # pulamos escapes simples \" 
        if ch == "\\" and k + 1 < len(html):
            k += 2
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return unescape_js(html[j : k + 1])
        k += 1
    return None


MEDIDA_NO_NOME = re.compile(r"\d+(?:[.,]\d+)?\s*(?:kg|g|gr|gramas?|ml|l|litros?)\b", re.I)


def parse_pagina_produto(html: str, url: str) -> dict[str, Any] | None:
    m = re.search(r"/produto/(\d+)/", url)
    if not m:
        return None
    pid = m.group(1)
    # HTML escapado: /0/48067\"},\"preco\":{...}
    idx = html.find(f"/0/{pid}")
    if idx < 0:
        return None
    janela = html[idx : idx + 8000]
    jm = re.search(r'preco\\?":\s*\{', janela)
    if not jm:
        return None
    blob = _objeto_apos(janela, janela[jm.start() : jm.end()])
    if not blob:
        # fallback: objeto começa no '{' imediatamente após preco":
        blob = _objeto_apos(janela[jm.end() - 1 :], "{")
        # _objeto_apos procura a ancora e depois o '{'; se ancora é '{', ok
    if not blob:
        return None
    try:
        preco = json.loads(blob)
    except json.JSONDecodeError:
        return None
    produto: dict[str, Any] = {}
    pm = re.search(rf'produto\\?":\s*\{{"prod_id\\?":\s*{pid}', janela)
    if pm:
        prod_blob = _objeto_apos(janela[pm.start() :], 'produto')
        # mais confiável: achar o '{' do produto
        rel = janela[pm.start() :]
        k = rel.find("{")
        if k >= 0:
            prod_blob = _objeto_apos(rel[k:], "{")
            if prod_blob:
                try:
                    produto = json.loads(prod_blob)
                except json.JSONDecodeError:
                    produto = {}
    regular = num(preco.get("prva_prod_preco")) or num(preco.get("preco_final"))
    oferta = num(preco.get("prva_preco_oferta")) or num(preco.get("preco_oferta_final"))
    clube = num(preco.get("prva_preco_clube_vantagem"))
    ini = preco.get("prva_dt_oferta_inicio")
    fim = preco.get("prva_dt_oferta_fim")
    if ini == "null":
        ini = None
    if fim == "null":
        fim = None
    nome = (produto.get("prod_descricao") or "").strip()
    if not nome:
        tm = re.search(r"<title>([^<]+)", html)
        nome = tm.group(1).strip() if tm else f"produto {pid}"
    params = {}
    # unidade aproximada
    unidade = None
    emb_m = re.search(r'emb_descricao\\?":\\?"([^"\\]+)', janela)
    frac_m = re.search(r'fracao_descricao\\?":\\?"([^"\\]+)', janela)
    if frac_m:
        unidade = frac_m.group(1)
    elif emb_m and emb_m.group(1) not in {"UN", "UNIDADE"}:
        unidade = emb_m.group(1)
    # A "fração" de venda (ex.: 200g) não é o tamanho da embalagem: quando o nome já traz a medida
    # (ex.: "Café 250g"), o nome vale e a fração não vai para o app (evita "250g" no nome e "200g" na unidade).
    if unidade and MEDIDA_NO_NOME.search(produto.get("prod_descricao") or ""):
        unidade = None
    imagem = produto.get("prod_imagem") or produto.get("prod_imagem_2")
    if imagem and "produto_default" in imagem:
        imagem = None
    marca = (produto.get("prod_marca") or "").strip() or None
    if not marca:
        mm = re.search(r'prod_marca\?":\?"([^"\\]*)', janela)
        if mm and mm.group(1) and mm.group(1) != "null":
            marca = unescape_js(mm.group(1)).strip() or None
    if not imagem:
        # A foto fica fora da janela do preço: procura no HTML todo (og:image e prod_imagem da própria página).
        for padrao in (
            r'property="og:image" content="(https?:[^"]+)"',
            r'prod_imagem\\?":\\?"(https?:[^"\\]+)',
        ):
            im = re.search(padrao, html)
            if im:
                cand = unescape_js(im.group(1))
                if "produto_default" not in cand and "/img/logo/" not in cand:
                    imagem = cand
                    break
    return {
        "id": pid,
        "url": url,
        "nome": nome,
        "marca": marca,
        "unidade": unidade,
        "imagem": imagem,
        "preco": regular,
        "precoOferta": oferta,
        "precoClube": clube,
        "ofertaInicio": ini,
        "ofertaFim": fim,
        "percentualOferta": num(preco.get("prva_percentual_desconto_oferta")),
        "percentualClube": num(preco.get("prva_percentual_desconto_clube_ofertas")),
        "fracionado": bool(preco.get("fracionado")),
    }



def iso_para_dia_sp(iso: str | None) -> str | None:
    if not iso or iso == "null":
        return None
    try:
        # 2026-11-30T03:00:01.000000Z
        raw = iso.replace("Z", "+00:00")
        dt = datetime.fromisoformat(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(TZ).date().isoformat()
    except ValueError:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", iso):
            return iso
        return None


def validade_txt(ini: str | None, fim: str | None) -> str:
    if ini and fim:
        return f"{ini} a {fim}"
    if fim:
        return fim
    if ini:
        return ini
    return "não informada"


def item_base(**kw: Any) -> dict[str, Any]:
    out = {
        "loja": LOJA,
        "cidades": list(CIDADES),
        "produto": kw.get("produto"),
        "marca": kw.get("marca") or "",
        "unidade": kw.get("unidade") or "",
        "preco": kw.get("preco"),
        "precoDe": kw.get("precoDe"),
        "precoClube": kw.get("precoClube"),
        "exigeClube": kw.get("exigeClube"),
        "validade": kw.get("validade", "não informada"),
        "validadeInicio": kw.get("validadeInicio"),
        "validadeFim": kw.get("validadeFim"),
        "fonte": kw.get("fonte"),
        "coletadoEm": kw.get("coletadoEm") or agora_iso(),
        "confianca": kw.get("confianca", "alta"),
        "observacao": kw.get("observacao", ""),
        "precoCondicional": kw.get("precoCondicional"),
        "condicao": kw.get("condicao", ""),
        "precoApp": None,
        "precoAppCartao": None,
        "regiaoConfirmada": True,
        "arquivoLocal": kw.get("arquivoLocal"),
        "mercadoIds": list(MERCADO_IDS),
        "imagemLojaUrl": kw.get("imagemLojaUrl"),
        "fonteUrl": kw.get("fonteUrl"),
    }
    return out


CAMPANHA_DARE = "DARE Especial"
ID_MAX = 160

_HORTI = (
    "alface", "tomate", "banana", "batata", "cebola", "cenoura", "fruta",
    "maçã", "maca ", "laranja", "mamão", "mamao", "melancia", "melão", "melao",
    "pêssego", "pessego", "uva ", "uva s", "morango", "limão", "limao",
    "horti", "verdura", "legume", "couve", "brócolis", "brocolis", "agrião",
    "agriao", "pepino", "inhame", "milho verde", "ameixa bandeja", "cereja",
    "salada",
)
_ACOUGUE = (
    "bovino", "frango", "alcatra", "picanha", "filé", "file ", "filezinho",
    "contrafilé", "contrafile", "linguiça", "linguica", "bacon", "presunto",
    "costela", "costelinha", "lombo", "peito", "coxa", "asa ", "coxinha da asa",
    "açougue", "acougue", "carne", "peru ", "chester", "tender", "salsicha",
    "hambúrguer", "hamburguer", "salmão", "salmao", "peixe", "miolo",
    "copa sadia", "salame",
)
_LIMPEZA = (
    "detergente", "sabão", "sabao", "amaciante", "água sanitária", "agua sanitaria",
    "desinfetante", "papel higi", "papel higien", "toalha de papel", "limpador",
    "veja ", "omo ", "ypê", "ype ", "alvejante", "esponja", "sabonete",
    "shampoo", "condicionador", "desodorante", "absorvente", "fralda",
    "lava-roupas", "lava roupas",
)


def slug(s: str) -> str:
    n = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode()
    n = re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")
    return n


def pretty_name(s: str) -> str:
    s = re.sub(r"\s+", " ", s or "").strip()
    parts: list[str] = []
    for w in s.split(" "):
        if w.isupper() and len(w) <= 3:
            parts.append(w)
        else:
            parts.append(w.capitalize() if w == w.upper() or w == w.lower() else w)
    return " ".join(parts)


def categoria_de(nome: str, unidade: str = "") -> str:
    t = f"{nome} {unidade}".lower()
    if any(k in t for k in _HORTI):
        return "hortifruti"
    if any(k in t for k in _ACOUGUE):
        return "acougue"
    if any(k in t for k in _LIMPEZA):
        return "limpeza"
    return "mercearia"


def ddmm(iso: str | None) -> str | None:
    if iso and re.fullmatch(r"\d{4}-\d{2}-\d{2}", iso):
        return f"{iso[8:10]}/{iso[5:7]}"
    return None


def produto_id_de_url(url: str | None) -> str | None:
    if not url:
        return None
    m = re.search(r"/produto/(\d+)/", url)
    return m.group(1) if m else None


def id_oferta(item: dict[str, Any], tipo: str) -> str:
    pid = produto_id_de_url(item.get("fonteUrl") if isinstance(item.get("fonteUrl"), str) else None)
    if tipo == "online" and pid:
        return f"varandas-online-{pid}"[:ID_MAX]
    base = slug(f"{item.get('produto') or ''} {item.get('marca') or ''} {item.get('unidade') or ''}")
    return f"varandas-{base}-{tipo}"[:ID_MAX]


def e_oferta_clube(item: dict[str, Any]) -> bool:
    return bool(item.get("exigeClube") or item.get("precoClube") is not None or item.get("precoCondicional"))


def para_oferta_app(item: dict[str, Any]) -> dict[str, Any] | None:
    """Converte o item interno para o formato compacto de public/dados/ofertas.json."""
    preco = item.get("preco")
    if preco is None:
        return None
    clube = e_oferta_clube(item)
    tipo = "clube" if clube else "online"
    validade_fim = item.get("validadeFim") if isinstance(item.get("validadeFim"), str) else None
    validade = ddmm(validade_fim)
    nome = pretty_name(str(item.get("produto") or ""))
    unidade = item.get("unidade") or None
    out: dict[str, Any] = {
        "id": id_oferta(item, tipo),
        "mercadoIds": list(MERCADO_IDS),
        "nome": nome,
        "preco": float(preco),
        "mediaBairro": float(preco),
        "categoria": categoria_de(nome, unidade or ""),
        "foto": "ia",
        "fonte": "Site",
        "validade": validade,
        "confirmacoes": 0,
        "origem": "varandas",
        "coletadoEm": item.get("coletadoEm"),
        "primeiraVezEm": item.get("coletadoEm"),
    }
    if item.get("precoDe") is not None:
        out["precoDe"] = item["precoDe"]
    if item.get("fonteUrl"):
        out["fonteUrl"] = item["fonteUrl"]
    if item.get("validadeInicio"):
        out["validadeInicio"] = item["validadeInicio"]
    if validade_fim:
        out["validadeFim"] = validade_fim
    if unidade:
        out["unidade"] = unidade
    if item.get("marca"):
        out["marca"] = item["marca"]
    if item.get("observacao"):
        out["observacao"] = item["observacao"]
    if item.get("confianca"):
        out["confianca"] = item["confianca"]
    if item.get("imagemLojaUrl"):
        out["imagemLojaUrl"] = item["imagemLojaUrl"]
    if clube:
        out["campanha"] = CAMPANHA_DARE
        if item.get("precoClube") is not None:
            out["precoClube"] = item["precoClube"]
        if item.get("exigeClube"):
            out["exigeClube"] = item["exigeClube"]
        if item.get("precoCondicional") is not None:
            out["cashbackClube"] = item["precoCondicional"]
    else:
        out["lojaOnline"] = True
    return out


def self_test_formato() -> None:
    coletado = "2026-12-06T19:00:00-03:00"
    clube = item_base(
        produto="Vinho espanhol Pata Negra",
        marca="Pata Negra",
        unidade="750 ml",
        preco=44.9,
        precoDe=54.9,
        precoClube=44.9,
        exigeClube=CLUBE,
        validadeInicio="2026-11-24",
        validadeFim="2026-12-31",
        fonteUrl=TIENDEO_LISTA,
        coletadoEm=coletado,
        observacao=OBS_CLUBE,
    )
    app_c = para_oferta_app(clube)
    assert app_c is not None
    assert app_c["id"].startswith("varandas-") and app_c["id"].endswith("-clube")
    assert app_c["mercadoIds"] == MERCADO_IDS
    assert app_c["campanha"] == CAMPANHA_DARE
    assert app_c["exigeClube"] == CLUBE
    assert app_c["precoClube"] == 44.9
    assert "lojaOnline" not in app_c
    assert app_c["validade"] == "31/12"
    assert app_c["coletadoEm"].endswith("-03:00")
    assert app_c["primeiraVezEm"] == coletado
    assert app_c["fonte"] == "Site"
    assert app_c["origem"] == "varandas"
    online = item_base(
        produto="CAFE TORRADO 500G",
        marca="Pilão",
        unidade="500 g",
        preco=12.9,
        precoDe=15.9,
        validadeInicio="2026-11-30",
        validadeFim="2026-12-10",
        fonteUrl=f"{BASE_LOJA}/produto/48067/cafe-torrado-500g",
        coletadoEm=coletado,
        observacao=OBS_ONLINE,
    )
    app_o = para_oferta_app(online)
    assert app_o is not None
    assert app_o["id"] == "varandas-online-48067"
    assert app_o["lojaOnline"] is True
    assert "exigeClube" not in app_o
    assert "campanha" not in app_o
    assert app_o["nome"] == "Cafe Torrado 500g" or "Cafe" in app_o["nome"]
    assert app_o["validade"] == "10/12"
    sem = item_base(produto="X", preco=None, coletadoEm=coletado)
    assert para_oferta_app(sem) is None
    print("self-test formato: ok")



def descobrir_encarte_tiendeo() -> dict[str, Any]:
    """Lê só a listagem pública (não /Catalogos/)."""
    code, html = get_text(TIENDEO_LISTA)
    if code != 200:
        return {"ok": False, "erro": f"Tiendeo listagem HTTP {code}"}
    # objeto do encarte DARE / Varandas
    flyers = []
    for m in re.finditer(
        r'\{"id":"(?P<id>\d+)","retailer_id":"(?P<rid>\d+)","title":"(?P<title>[^"]+)","start_date":"(?P<start>[^"]+)","end_date":"(?P<end>[^"]+)","publication_url":"(?P<pub>[^"]+)"',
        html,
    ):
        title = m.group("title")
        pub = m.group("pub")
        if "888969" in pub or "DARE" in title.upper() or "VARANDAS" in title.upper():
            pub_id = None
            mm = re.search(r"pt_br_(\w+)", pub)
            if mm:
                pub_id = mm.group(1)
            flyers.append(
                {
                    "id": m.group("id"),
                    "title": title,
                    "start": m.group("start"),
                    "end": m.group("end"),
                    "publication_url": pub,
                    "pub_id": pub_id,
                }
            )
    # também imageAssets firstPage
    return {"ok": True, "flyers": flyers, "n_dare": sum(1 for f in flyers if "DARE" in f["title"].upper())}


def paginas_encarte(pub_id: str) -> dict[str, Any]:
    code, raw = get_text(SHOPFULLY_PAGES.format(pub_id=pub_id))
    if code != 200:
        return {"ok": False, "erro": f"ShopFully HTTP {code}", "paginas": []}
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        return {"ok": False, "erro": f"JSON inválido: {e}", "paginas": []}
    pags = []
    for k, v in data.items():
        if not isinstance(v, dict) or "pageNumber" not in v:
            continue
        reps = v.get("pageRepresentationDescriptors") or []
        best = max(reps, key=lambda r: r.get("height") or 0, default=None)
        path = (best or {}).get("pageRepresentation", {}).get("resourcePath")
        url = ("https://" + path) if path and not path.startswith("http") else path
        pags.append({"pagina": v["pageNumber"], "url": url, "w": (best or {}).get("width"), "h": (best or {}).get("height")})
    pags.sort(key=lambda p: p["pagina"])
    return {"ok": True, "paginas": pags, "n": len(pags)}


def coletar_encarte_dare(coletado: str) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    meta: dict[str, Any] = {"fonte": "encarte-dare-especial"}
    try:
        disc = descobrir_encarte_tiendeo()
        meta["tiendeo"] = disc
    except Exception as e:
        meta["tiendeo"] = {"ok": False, "erro": str(e)}
        disc = {"ok": False, "flyers": []}

    pub_id = "888969"
    if disc.get("flyers"):
        # prefere o DARE atual
        dare = [f for f in disc["flyers"] if "DARE" in f["title"].upper() and f.get("pub_id")]
        if dare:
            pub_id = dare[0]["pub_id"]
            meta["flyer_atual"] = dare[0]
    try:
        pags = paginas_encarte(pub_id)
        meta["paginas"] = pags
    except Exception as e:
        meta["paginas"] = {"ok": False, "erro": str(e)}

    if pub_id != "888969":
        meta["aviso"] = (
            f"O encarte público atual é {pub_id}, diferente do DARE ESPECIAL "
            "888969 (24/11 a 31/12/2026) lido neste coletor. Os itens abaixo "
            "continuam sendo os do encarte 888969; uma leitura visual do novo "
            "encarte ainda não foi automatizada (as páginas não têm camada de texto)."
        )

    # preços regulares da loja online (HTML público)
    regulares: dict[str, list[float]] = {}
    urls = []
    for marca, us in PRECOS_REGULARES_URLS.items():
        for u in us:
            urls.append((marca, u))
    def fetch_reg(par: tuple[str, str]) -> tuple[str, float | None, str]:
        marca, url = par
        try:
            code, html = get_text(url)
            if code != 200:
                return marca, None, f"HTTP {code}"
            p = parse_pagina_produto(html, url)
            if not p:
                return marca, None, "sem preco"
            # preço de gôndola online (não o do clube, que costuma vir nulo)
            val = p["preco"]
            return marca, val, "ok"
        except Exception as e:
            return marca, None, str(e)

    falhas_reg = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        for marca, val, st in ex.map(fetch_reg, urls):
            if val is not None:
                regulares.setdefault(marca, []).append(val)
            elif st != "ok":
                falhas_reg.append({"marca": marca, "status": st})
    meta["precosRegularesOnline"] = {k: {"valores": v, "min": min(v), "max": max(v)} for k, v in regulares.items()}
    meta["precosRegularesFalhas"] = falhas_reg[:20]

    itens: list[dict[str, Any]] = []
    ini, fim = "2026-11-24", "2026-12-31"
    for row in ENCARTE_DARE_888969:
        marca = row["marca"]
        chave = row.get("chavePreco") or marca
        regs = regulares.get(chave) or []
        preco_de = None
        obs_reg = ""
        if regs:
            mn, mx = min(regs), max(regs)
            if abs(mn - mx) < 0.05:
                preco_de = round(mn, 2)
                obs_reg = f" Preço regular na loja online: R$ {preco_de:.2f}.".replace(".", ",")
            else:
                # faixa: não atribuímos um único precoDe
                obs_reg = (
                    f" Preço regular na loja online (vários tipos): "
                    f"R$ {mn:.2f} a R$ {mx:.2f}.".replace(".", ",")
                )
        cashback = row.get("cashback")
        preco_clube = row.get("precoClube")
        preco = preco_clube if preco_clube is not None else (preco_de if preco_de is not None else None)
        condicao = ""
        preco_cond = None
        if cashback is not None:
            condicao = f"Ganhe R$ {cashback:.2f} de cashback no {CLUBE_OFICIAL}".replace(".", ",")
            preco_cond = cashback
        obs = OBS_CLUBE + " Encarte mostra vários tipos/rotulos na mesma faixa de preço." + obs_reg
        obs += " Bebida alcoólica (+18)."
        itens.append(
            item_base(
                produto=row["produto"] + " (vários tipos)" if marca != "Grambell" else row["produto"],
                marca=marca,
                unidade=row["unidade"],
                preco=preco,
                precoDe=preco_de if preco_clube is not None else None,
                precoClube=preco_clube,
                exigeClube=CLUBE,
                validade=validade_txt(ini, fim),
                validadeInicio=ini,
                validadeFim=fim,
                fonte=FONTE_ENCARTE + f", pág. {row['pagina']}",
                fonteUrl=TIENDEO_LISTA,
                coletadoEm=coletado,
                confianca="alta",
                observacao=obs.strip(),
                precoCondicional=preco_cond,
                condicao=condicao,
                arquivoLocal=None,
            )
        )
    return itens, meta


def urls_sitemap() -> list[str]:
    code, xml = get_text(SITEMAP_INDEX)
    if code != 200:
        raise RuntimeError(f"sitemap index HTTP {code}")
    parts = re.findall(r"<loc>([^<]+)</loc>", xml)
    urls: list[str] = []
    for part in parts:
        if "categories" in part:
            continue
        c2, body = get_text(part)
        if c2 != 200:
            continue
        urls.extend(re.findall(r"<loc>([^<]+)</loc>", body))
    # só páginas de produto
    return [u for u in urls if "/produto/" in u]


def coletar_loja_online(coletado: str, max_workers: int = 10) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    urls = urls_sitemap()
    meta: dict[str, Any] = {"sitemapProdutos": len(urls), "http404": 0, "falhas": 0, "lidas": 0, "ofertas": 0, "clubeNoSite": 0}
    itens: list[dict[str, Any]] = []

    def uma(url: str) -> dict[str, Any] | str:
        try:
            code, html = get_text(url, timeout=20)
            if code == 404:
                return "404"
            if code != 200:
                return f"HTTP {code}"
            p = parse_pagina_produto(html, url)
            if not p:
                return "parse"
            return p  # type: ignore
        except Exception as e:
            return f"erro:{e}"

    with ThreadPoolExecutor(max_workers=max_workers) as ex:
        futs = {ex.submit(uma, u): u for u in urls}
        for fut in as_completed(futs):
            res = fut.result()
            if res == "404":
                meta["http404"] += 1
                continue
            if isinstance(res, str):
                meta["falhas"] += 1
                continue
            meta["lidas"] += 1
            if res.get("precoClube"):
                meta["clubeNoSite"] += 1
            if not res.get("precoOferta") and not res.get("precoClube"):
                continue
            meta["ofertas"] += 1
            ini = iso_para_dia_sp(res.get("ofertaInicio"))
            fim = iso_para_dia_sp(res.get("ofertaFim"))
            preco_oferta = res.get("precoOferta")
            preco_reg = res.get("preco")
            preco_clube = res.get("precoClube")
            # Se houver clube, o preço de destaque é o do clube; senão, o de oferta online.
            if preco_clube:
                preco = preco_clube
                preco_de = preco_reg
                exige = CLUBE
                obs = OBS_CLUBE + " " + OBS_ONLINE
            else:
                preco = preco_oferta
                preco_de = preco_reg if preco_reg and preco_oferta and preco_reg > preco_oferta + 0.009 else None
                exige = None
                obs = OBS_ONLINE
                if not ini and not fim:
                    obs += " A página não informou a janela da oferta (só o preço promocional)."
            itens.append(
                item_base(
                    produto=res["nome"],
                    marca=res.get("marca") or "",
                    unidade=res.get("unidade") or "",
                    preco=preco,
                    precoDe=preco_de,
                    precoClube=preco_clube,
                    exigeClube=exige,
                    validade=validade_txt(ini, fim),
                    validadeInicio=ini,
                    validadeFim=fim,
                    fonte=res["url"],
                    fonteUrl=res["url"],
                    coletadoEm=coletado,
                    confianca="alta" if (ini or fim) else "media",
                    observacao=obs,
                    imagemLojaUrl=res.get("imagem"),
                )
            )
    return itens, meta


def main() -> int:
    ap = argparse.ArgumentParser(description="Coleta pública de ofertas do Varandas (Santos)")
    ap.add_argument("--saida", default="varandas.json")
    ap.add_argument("--com-loja-online", action="store_true", help="Percorre o sitemap e lê o HTML público de cada produto (milhares de pedidos).")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--self-test", action="store_true", help="Valida o formato do pacote do app e sai, sem rede.")
    args = ap.parse_args()

    if args.self_test:
        self_test_formato()
        return 0

    coletado = agora_iso()
    t0 = time.time()
    encarte, meta_e = coletar_encarte_dare(coletado)
    online: list[dict[str, Any]] = []
    meta_o: dict[str, Any] = {"pulado": True}
    if args.com_loja_online:
        online, meta_o = coletar_loja_online(coletado, max_workers=args.workers)

    # Dedup grosseiro: ofertas online que já estão no encarte do clube (mesmo nome frouxo) ficam as duas,
    # porque uma é preço de clube na loja física e a outra é preço da internet.
    todos = encarte + online
    resumo = {
        "coletadoEm": coletado,
        "site": BASE_LOJA,
        "clube": CLUBE_OFICIAL,
        "comoAtivarClube": COMO_ATIVAR,
        "lojasSantosSaoVicente": {
            "santos": MERCADO_IDS,
            "saoVicente": [],
            "obs": "As 5 lojas Varandas e o Empório ficam em Santos; não há unidade em São Vicente.",
        },
        "totais": {
            "encarteClube": len(encarte),
            "encarteClubeComPrecoGondola": sum(1 for i in encarte if i.get("precoClube") is not None),
            "encarteClubeSoCashback": sum(1 for i in encarte if i.get("precoClube") is None and i.get("precoCondicional")),
            "lojaOnlineOfertas": len(online),
            "lojaOnlineComClube": sum(1 for i in online if i.get("precoClube")),
            "total": len(todos),
        },
        "bloqueios": {
            "folheteriaSicompra": (
                "A aba /folheteria da loja online só carrega depois do token de "
                "integração da empresa (POST https://www.supermercadovarandasonline.com.br/api/company-login "
                "e depois Bearer em https://sicomprasafe.yourintegration.top/api/v1/aplicativo/folheteria). "
                "Não usamos esse token: é credencial de integração, e o robots.txt da loja bloqueia /api/."
            ),
            "tiendeoCatalogos": (
                "O robots.txt do Tiendeo bloqueia /Catalogos/ (páginas internas do folheto). "
                "Usamos só a listagem /ofertas-catalogos/supermercados-varandas e as imagens "
                "públicas no CDN shopfully.cloud / publication API."
            ),
            "zmagsViewer": (
                "http://viewer.zmags.com/publication/pt_br_888969 falhou por certificado SSL "
                "(hostname não confere). O descritor público da ShopFully funcionou."
            ),
        },
        "metaEncarte": meta_e,
        "metaLojaOnline": meta_o,
        "duracaoSegundos": round(time.time() - t0, 1),
    }
    ofertas_app: list[dict[str, Any]] = []
    ids_usados: set[str] = set()
    puladas = 0
    for it in todos:
        o = para_oferta_app(it)
        if o is None:
            puladas += 1
            continue
        oid = o["id"]
        if oid in ids_usados:
            n = 2
            while f"{oid}-{n}" in ids_usados:
                n += 1
            oid = f"{oid}-{n}"[:ID_MAX]
            o["id"] = oid
        ids_usados.add(oid)
        ofertas_app.append(o)
    resumo["totais"]["pacoteApp"] = len(ofertas_app)
    resumo["totais"]["semPrecoPuladas"] = puladas

    path = Path(args.saida)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(ofertas_app, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    resumo_path = path.with_name(path.stem + "-resumo.json")
    resumo_path.write_text(json.dumps(resumo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    linha = resumo["totais"] | {"saida": str(path), "resumo": str(resumo_path), "duracaoSegundos": resumo["duracaoSegundos"]}
    print(json.dumps(linha, ensure_ascii=False, indent=2))
    print(json.dumps(resumo, ensure_ascii=False, indent=2), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
