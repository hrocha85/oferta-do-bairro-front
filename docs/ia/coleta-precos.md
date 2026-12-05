# Rotina de IA: coleta de preços

Coleta preços de Instagram/Facebook das lojas, apps, catálogos e sites (ex.: vsis.com.br). Leia também `AGENTS.md`.

1. Colete **somente** de lojas em cidades habilitadas (`src/config/featureFlags.ts`, `enabled: true`). Hoje: Santos e São Vicente.
2. Para cada preço, registre **URL da fonte** e **data/hora da coleta**.
3. **Nunca invente preços.** Sem preço claro na fonte, não registre.
4. Item incerto (foto ilegível, preço ambíguo, validade desconhecida, produto duvidoso): marque `revisar` com o motivo, para revisão humana.
5. Normalize unidades: kg/g/L/ml/un; registre preço por unidade de medida e também o valor anunciado; vírgula decimal → ponto; moeda em BRL.
6. Não colete dados pessoais nem use logos/imagens reais das lojas; imagens são ilustrativas.
7. Respeite termos de uso e limites de acesso das fontes.
8. Saída: lista com loja, produto, preço, unidade, fonte (URL), data, status (`ok` | `revisar`), observação.
