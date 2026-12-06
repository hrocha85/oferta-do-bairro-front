# Rotina de IA: coleta de preços

Coleta preços de Instagram/Facebook das lojas, apps, catálogos e sites (ex.: vsis.com.br). Leia também `AGENTS.md`.

1. Colete **somente** de lojas em cidades habilitadas (`src/config/featureFlags.ts`, `enabled: true`). Hoje: Santos e São Vicente.
2. Para cada preço, registre **URL da fonte** e **data/hora da coleta**.
3. **Nunca invente preços.** Sem preço claro na fonte, não registre.
4. Item incerto (foto ilegível, preço ambíguo, validade desconhecida, produto duvidoso): marque `revisar` com o motivo, para revisão humana.
5. Em cada oferta, preencha o campo opcional `campanha` com o nome da promoção **exatamente como a loja publicou** (título do encarte, do post/reel do Instagram ou do banner do site — por exemplo «Terça da Feirinha», «Boa do Dia», «Quarta Verde», «Vem pra Feirassaí»). **Não invente nome.** Se a fonte não trouxer um nome de campanha, deixe `campanha` vazio (não use identificador de encarte, slug de URL nem chamada de produto como «Oferta imperdível»). Preço de clube (ex.: Clube Daré) é campo separado e não vai em `campanha`.
6. Normalize unidades: kg/g/L/ml/un; registre preço por unidade de medida e também o valor anunciado; vírgula decimal → ponto; moeda em BRL.
7. Não colete dados pessoais nem use logos/imagens reais das lojas; imagens são ilustrativas.
8. Respeite termos de uso e limites de acesso das fontes.
9. Saída: lista com loja, produto, preço, unidade, fonte (URL), data, status (`ok` | `revisar`), observação e `campanha` (quando a fonte publicar um nome).
