# Rotina de IA: coleta de preços

Coleta preços de Instagram/Facebook das lojas, apps, catálogos e sites (ex.: vsis.com.br). Leia também `AGENTS.md`.

1. Colete **somente** de lojas em cidades habilitadas (`src/config/featureFlags.ts`, `enabled: true`). Hoje: Santos e São Vicente.
2. Para cada preço, registre **URL da fonte** e **data/hora da coleta**.
3. **Nunca invente preços.** Sem preço claro na fonte, não registre.
4. Item incerto (foto ilegível, preço ambíguo, validade desconhecida, produto duvidoso): marque `revisar` com o motivo, para revisão humana.
5. Em cada oferta, preencha o campo opcional `campanha` com o nome da promoção **exatamente como a loja publicou** (título do encarte, do post/reel do Instagram ou do banner do site — por exemplo «Terça da Feirinha», «Boa do Dia», «Quarta Verde», «Vem pra Feirassaí»). **Não invente nome.** Se a fonte não trouxer um nome de campanha, deixe `campanha` vazio (não use identificador de encarte, slug de URL nem chamada de produto como «Oferta imperdível»). Preço de clube (ex.: Clube Daré) é campo separado e não vai em `campanha`.
6. Normalize unidades: kg/g/L/ml/un; registre preço por unidade de medida e também o valor anunciado; vírgula decimal → ponto; moeda em BRL. **Tamanho da embalagem:** preencha `unidade` com a medida que a fonte publica ("pet 200 ml", "pacote 500 g", "pack 6x80 g", "12 rolos"); se o nome já traz a medida ("Café 250g"), mantenha no nome e não preencha `unidade` com outro valor (o app lê o tamanho do nome e da `unidade`, e compara "Também tem aqui" só entre produtos do mesmo tamanho). Nunca use um valor padrão (como "200g") quando a fonte não informa.
   - Colosso (onlinesim): guarde também `ean` = `barcode` do produto; é ele que liga a oferta à foto do Open Food Facts sem ambiguidade.
7. Não colete dados pessoais nem use logos das lojas. Foto de produto: só a do próprio site/encarte da loja (`imagemLojaUrl`, quando a página do produto da oferta traz a foto) ou do Open Food Facts (licença CC BY-SA), validada por marca e tamanho; sem foto confiável, o app mostra a ilustração com o selo "Imagem ilustrativa". Nunca associe uma foto a um produto de marca ou tamanho diferente.
8. Respeite termos de uso e limites de acesso das fontes.
9. Saída: lista com loja, produto, preço, unidade, fonte (URL), data, status (`ok` | `revisar`), observação e `campanha` (quando a fonte publicar um nome).
