# Oferta do Bairro — PWA (protótipo funcional)

> Nome **provisório** (1º da Seção 8 do plano). Todos os mercados, preços, pessoas e contatos são **fictícios**, e a tela mostra a pílula "Protótipo · dados fictícios".

PWA mobile-first feita a partir das 8 telas da Jéssica (Marketing), em `../telas/`, e do plano do produto ("Ficha Técnica — App Colaborativo de Ofertas de Mercados Locais", Google Doc). O público principal tem 50 anos ou mais.

## Como rodar

```bash
cd /workspace/app-ofertas-bairro/pwa
npm install
npm run dev          # desenvolvimento: http://localhost:5173
npm run build        # tsc + vite build + service worker (dist/)
npm run preview      # serve o build: http://localhost:4173 (o service worker só funciona aqui)
```

Verificação (com `npm run preview` rodando em outro terminal):

```bash
npm run screenshots  # 8 telas 390x844 @3x em screenshots/ e comparativo original x app em comparacao/
npm run smoke        # teste de fumaça dos fluxos (onboarding, joinha, busca, lista, contribuir, offline...)
npm run instalavel   # pergunta ao Chromium (CDP) se a PWA é instalável
```

Os scripts aceitam `CHROME=/caminho/do/chrome` e `BASE=http://host:porta`.

### Dados públicos e imagens OFF (rotina de coleta)

Após atualizar o pacote de ofertas em `public/dados/` (via `scripts/preparar-dados-publicos.mjs` ou commit da rotina), rode o enriquecimento de fotos de embalagem no Open Food Facts. O script é **incremental**: reutiliza `scripts/cache/off-imagens.json` (produtos já marcados como `nomatch` ou com match válido não voltam a consultar a API, salvo revalidação ou `--force`).

```bash
# 1) Quando houver novo dump em ODB_DATA_DIR (opcional na rotina local)
ODB_DATA_DIR=/caminho/do/dump node scripts/preparar-dados-publicos.mjs

# 2) Busca/revalida fotos OFF → public/dados/imagens.json
node scripts/imagens-openfoodfacts.mjs

# Reconsultar tudo que estava como nomatch (ex.: após mudança de busca)
node scripts/imagens-openfoodfacts.mjs --force
```

Regras de match: mesma marca, quantidade compatível (tolerância 10%), mesmo tipo de embalagem (lata, garrafa, TP, etc.) e, para carnes/frios vendidos por kg, mesmo corte/tipo no nome OFF — na dúvida, o match é descartado.

#### Fotos das lojas, EAN e ilustrações (ordem na rotina)

Depois de `preparar-dados-publicos.mjs`, nesta ordem (cada script tem timeout de 8 s por requisição e limite de tempo total, então uma fonte travada não prende a rotina):

```bash
node scripts/imagens-lojas.mjs                       # foto do catálogo do Atacadão + página do produto no Varandas (marca, nome e TAMANHO iguais)
node scripts/imagens-ean.mjs --colosso-dir <dia>/fontes   # Colosso: foto do Open Food Facts por código de barras (barcode)
node scripts/imagens-openfoodfacts.mjs --max-minutos 8     # Open Food Facts por marca e nome (não consulta o que já tem foto da loja)
node scripts/tipos-ilustracao.mjs                    # ilustração por tipo (com trava: só vale se a primeira palavra do nome combina)
```

Chaves de `imagens.json`: `marca::nome` (Open Food Facts) e `marca::nome@200ml` (foto de uma loja ou por EAN, só para aquele tamanho). O app usa primeiro a chave com tamanho e descarta foto cuja embalagem seja de outro tamanho.

Medir cobertura (foto real, ilustração, ícone e tamanho, por loja): `npx tsx scripts/medir-cobertura.mjs`.

Relatório rápido: `npx tsx scripts/relatorio-imagens.mjs`.

## Rotas (as 8 telas)

| # | Tela | Rota | Barra inferior |
|---|---|---|---|
| 1 | Onboarding | `/boas-vindas` (abre sozinha no 1º acesso) | não |
| 2 | Home / Explorar | `/` (`?cat=hortifruti` etc.) | Início |
| 3 | Mapa de mercados | `/mapa` | Mapa |
| 4 | Detalhe da oferta | `/oferta/:id` | não (barra fixa Valeu! / Acabou) |
| 5 | Lista de compras | `/lista` | Lista |
| 6 | Contribuir | `/contribuir` | não (fluxo guiado) |
| 7 | Perfil e gamificação | `/perfil` | Perfil |
| 8 | Perfil do mercado | `/mercado/:id` | Mapa |

Fluxo: Onboarding → Home → (oferta → mercado) · Mapa → pino → "Ver ofertas" → Perfil do mercado → oferta · Lista → oferta · Contribuir → oferta publicada · Perfil. O selo de bairro na Home volta ao onboarding.

## O que funciona (com dados mockados e persistência em localStorage)

- **Onboarding:** bairro/CEP com validação, "Usar minha localização" (pede o GPS e, no protótipo, sempre cai em Vila Esperança) e até 3 mercados favoritos (viram mercados seguidos).
- **Home:** busca por produto ou mercado (sem acento, por prefixo), filtro por categoria (tocar de novo desliga), carrossel de destaques e cartões com **Valeu! (Joinha)**: liga/desliga, soma +1 confirmação e +2 pontos.
- **Mapa:** pinos com número de ofertas, seleção do mercado no cartão de baixo, filtros "Até 1 km", "Aberto agora" e "Categorias" (menu), busca de mercado ou produto, "Ver ofertas" e "Traçar rota".
- **Detalhe:** selo "Imagem ilustrativa" (IA) ou "Foto da comunidade", comparação com a média do bairro, **Seguir item** (salvar), fonte e contatos, **Acabou / Divergente** (diálogo; +3 pontos ficam pendentes até a confirmação), comentários (+5 pontos) e "Pôr na minha lista".
- **Lista:** adicionar item. Cada item mostra a **melhor oferta da região** (casamento por palavras com o catálogo). Tem visão por mercado (com subtotal) ou por item, marcar como comprado, tirar os marcados, total estimado e economia em relação à média do bairro.
- **Contribuir:** 3 passos. (1) câmera (`capture=environment`) ou galeria, com a foto reduzida a 640 px; (2) mercado, produto, preço e categoria; (3) aceite do aviso e publicação. A oferta entra no catálogo local com o selo "Foto da comunidade" e dá +15 pontos.
- **Perfil:** pontos, nível calculado pelos pontos, barra até o próximo nível, os 5 níveis, conquistas (tocar mostra a regra), histórico das contribuições, título no feminino ou no masculino (o doc pede a escolha) e "Recomeçar protótipo" (limpa o localStorage).
- **Perfil do mercado:** Seguir, WhatsApp, Ligar, Instagram, Site, Traçar rota, aba "Ofertas ativas (N)" e aba "Avaliações da comunidade".
- **PWA:** manifest (pt-BR, standalone, ícones 192, 512 e maskable 512, apple-touch-icon), service worker Workbox (`registerType: autoUpdate`) com precache do app e das fontes e fallback de navegação: **abre offline**. O Chromium devolve `installabilityErrors: []`.

Contatos dos mercados fictícios **não abrem** WhatsApp, telefone nem Instagram de verdade: aparece um aviso "Protótipo: no app real, abre…". Com `ficticio: false`, os links reais (`wa.me`, `tel:`, Instagram, site, Google Maps) já funcionam.

## Estrutura

```
src/
  main.tsx              ThemeProvider (MUI) + CssBaseline + Router + AppProvider + fontes @fontsource
  App.tsx               rotas; sem onboarding feito → /boas-vindas
  theme.ts              tema MUI (createTheme) com paleta, tipografia e tamanhos 50+
  art/art.ts            ilustrações e ícones SVG da Jéssica (GERADO: scripts/gerar-arte.py)
  components/
    ui.tsx              Art, Icon, Selo, FotoOferta, Pill, Voltar, Preco, Logo, FaixaPrototipo
    Layout.tsx          <Tela>: faixa do protótipo, área rolável, BottomNavigation, Snackbar
    CartaoOferta.tsx    cartão de oferta com Joinha
    contato.ts          links de contato/rota (e o aviso para dados fictícios)
  screens/              Onboarding, Home, Mapa, Detalhe, Lista, Contribuir, Perfil, Mercado
  data/
    types.ts            tipos de domínio (Mercado, Oferta, Nível, Conquista, EstadoUsuario…)
    mock/*.json         mercados, ofertas, comunidade (comentários/avaliações), gamificação, usuário
    repository.ts       CAMADA DE DADOS: CatalogoRepository (mock JSON) + EstadoRepository (localStorage)
    store.tsx           contexto React: estado, pontuação, joinha, avisos
    util.ts             preço em R$, distância, busca, melhor oferta, cálculo de nível
scripts/                gerar-arte.py, gerar-icones.py, screenshots.mjs, comparar.py, smoke.mjs, instalavel.mjs
screenshots/            8 PNGs 390x844 @3x do build
comparacao/             original (esq.) x app (dir.) por tela
```

### Usar a API (`oferta-do-bairro-back`)

1. Suba a API (`npm run dev` no repo `oferta-do-bairro-back`, porta 3333).
2. Crie `.env.local` com `VITE_API_URL=http://localhost:3333` (veja `.env.example`) e rode `npm run dev`.

Com a variável definida: o catálogo vem de `GET /api/catalogo`, a busca/categoria da Home de `GET /api/ofertas` e a contagem de ofertas por mercado do Mapa de `GET /api/mercados`. Sem a variável, ou se a API cair, o app usa os mocks e os filtros locais, como antes. As ofertas contribuídas pelo usuário continuam só no aparelho e são filtradas localmente. A Lista de compras ainda calcula o melhor preço no cliente (a API já tem `POST /api/lista/melhores-ofertas`).

### Trocar o mock por outra API

Toda leitura passa por `src/data/repository.ts`. Crie uma classe que implemente `CatalogoRepository.carregar(): Promise<Catalogo>` (por exemplo com `fetch('/api/…')`) e troque a instância `catalogoRepo`. O estado do usuário (joinhas, lista, pontos…) fica em `EstadoRepository`. Na versão com API, as ações de `store.tsx` (`toggleJoinha`, `pontuar`, publicar contribuição) viram chamadas ao backend, que passa a calcular pontos e confirmações (regras anti-fraude da Seção 4).

## Decisões

- **Stack:** Vite 8 + React 19 + TypeScript + **MUI 9** (`@mui/material` + Emotion) + React Router 7 + `vite-plugin-pwa` 2 (Workbox).
- **MUI como biblioteca de componentes** (pedido do Henrique). `src/theme.ts` traz `createTheme` com:
  - `primary` #1450B4 (dark #0B2F6E), `secondary` #F7861E com **`contrastText` grafite #1F2933** (branco sobre laranja reprova: 2,5:1), `success` #13703A, `error` #B42318, `text` #1F2933/#4A5563 e `divider` #D5DCE6.
  - Tipografia: **Baloo 2 800 nos h1–h6** (azul-noite) e **Atkinson Hyperlegible no corpo** (body1 19 px, body2 17 px, caption 15 px), mais as variantes próprias `price` e `sec`.
  - Botões com `minHeight` de **60 px** (o tamanho `compact` tem 52 px), raio 16, sem caixa alta e peso 700. O `outlined` tem borda de 2,5 px. Campos com 56 px ou mais e borda 2,5 px grafite.
  - BottomNavigation de 86 px com rótulos de 15,5 px; Tabs com indicador laranja de 5 px; ToggleButton segmentado; LinearProgress de 18 px; foco visível com contorno laranja de 3 px.
  - As telas usam `Button`, `TextField`, `InputBase`, `Card`, `Chip`, `Menu`, `Tabs/Tab`, `ToggleButtonGroup`, `Checkbox`, `Radio`, `Dialog`, `Snackbar`, `LinearProgress`, `Rating`, `BottomNavigation` e `ButtonBase`. O `sx` fica só para medidas finas de layout copiadas das telas.
- **Fontes auto-hospedadas** com `@fontsource` (só o subconjunto latin: Baloo 2 700/800 e Atkinson 400/700), em precache para funcionar offline.
- **Ilustrações:** em vez de redesenhar, `scripts/gerar-arte.py` importa `../telas/src/svg.py` e `telas.py` (da Jéssica) e gera `src/art/art.ts` com os mesmos SVGs (fachadas, produtos, medalhas, mapa e ícones; os ícones usam `currentColor`). O arquivo gerado fica versionado, então o repo não depende da pasta `telas/`.
- **Faixa superior:** a tela original tem barra de status falsa (9:41/bateria). O app mostra só a pílula "Protótipo · dados fictícios" na mesma altura (40 px), porque o celular já tem barra de status.
- **Acessibilidade 50+:** corpo de 18 a 21 px, metadados de 15 px ou mais (os selos sobre miniaturas têm 12,5 px em negrito, como diz a paleta.md), alvos de toque de **48 px ou mais** (botões principais de 52 a 60 px), contrastes AA/AAA da paleta, ícones sempre com texto, `aria-pressed` em filtros e toggles, `aria-label` em busca e campos, e retorno imediato por Snackbar a cada ação.
- **Dados:** ofertas de cada mercado batem com os números das telas (8, 5, 3 e 2 ofertas), e a lista inicial reproduz o total de R$ 51,77 e a economia de R$ 9,80. "Aberto agora" é um campo do mock, não depende do relógio, para os prints ficarem estáveis.
- **Pontos (Seção 4):** joinha +2, reporte +3 (pendente até a confirmação), comentário +5 e foto +15. No protótipo, os +15 entram na hora; no app real, só depois da verificação. Níveis: 0–99, 100–499, 500–1.499, 1.500–3.999 e 4.000+ (faixas das telas).

## Fidelidade às telas

Os prints estão em `screenshots/` e a comparação lado a lado em `comparacao/`.

**Fiel:** layout, cores, tipografia, ilustrações (os mesmos SVGs), textos, preços, selos, a barra inferior e o mapa (as mesmas posições de pinos, ruas e praça). As telas 2, 3, 5 e 7 ficaram quase idênticas.

**Diferenças conscientes:**
- Pílulas "Voltar", "Seguir" e "Seguir item" e os botões de fonte e contato da tela 4 têm **48 px de altura** (nas telas, cerca de 36 a 40 px) por causa da regra de alvo de toque. Isso empurra o conteúdo de 4, 6 e 8 uns 8 a 16 px para baixo.
- Abas do perfil do mercado com 56 px.
- Tela 8: a aba "Ofertas ativas (8)" lista as 8 ofertas reais do mock (café e arroz primeiro). A tela mostra frango e feijão.
- Tela 7: histórico com a atividade mais recente primeiro (joinha de hoje acima da foto de ontem). A tela mostra o contrário.
- Tela 4: mostra os 2 comentários com foto (a tela mostra 1 e diz "2 fotos"). Mais abaixo, o que a tela não mostra: campo de comentário e "Pôr na minha lista".
- O "do" do logotipo segue laranja #F7861E como na marca. Logotipos não entram no critério de contraste da WCAG.
- Estados que a tela não desenha: Joinha dado ("Você confirmou"), item seguido, aviso enviado, passos 2 e 3 do Contribuir, estados vazios.

## Divergências e dúvidas no plano (Google Doc)

1. **Seção 4, níveis:** a tabela de níveis não sai na leitura em texto pelo conector (provavelmente é tabela). Segundo o Marketing, o doc ainda diz "Olheiro(a) da Feira" no nível 2. O app usa a lista válida: Caçador(a) de Ofertas Iniciante, Consumidor(a) Fiel, Fiscal de Preço, Guru da Economia e Rei/Rainha das Ofertas. **O doc precisa ser atualizado.**
2. **Faixas de pontos dos níveis:** só aparecem nas telas (0–99 … 4.000+). Confirmar se valem.
3. **Seção 8, nomes:** Oferta do Bairro, Vizinho Econômico, Pechincha, Cestinha, Tá Barato Aqui e Economiza Bairro. Antes de escolher, falta checar INPI (classes 9, 35 e 42), domínio e @. "Oferta do Bairro" é provisório e está no manifest, no título e no logo (para trocar: `vite.config.ts`, `index.html` e `Logo` em `components/ui.tsx`).
4. **Conquistas:** os nomes estão no masculino ("Super Avaliador", "Pioneiro da Manhã"), enquanto os níveis têm forma feminina e masculina. Definir se as conquistas também terão as duas formas.
5. **"Rostos e pessoas são desfocados sozinhos":** o aviso da tela 6 promete isso, mas o protótipo **não desfoca** (precisa de backend ou modelo no aparelho). Não lançar com esse texto sem a função.
6. **Tela 4 pede "comentários",** e a tela da Jéssica só mostra fotos com legenda. Incluí o campo de comentário abaixo da dobra.
7. **Mapa interativo** (Seção 5, tela 3): o protótipo usa o mapa ilustrado da tela. Um mapa real (MapLibre/Leaflet + tiles e geolocalização) fica pendente.
8. **"Ofertas impulsionadas → Patrocinado"** (Seção 2) e **alertas de preço** (Seção 3) ainda não têm tela.
9. **Reporte "confirmado":** a regra de quantos vizinhos confirmam um reporte para liberar os +3 pontos não está definida.

## Pendências

- API real (catálogo, joinha, reporte, contribuições, pontos, anti-fraude) e login/conta.
- Desfoque automático de rostos, moderação e verificação de fotos antes do +15.
- Mapa real com geolocalização e consentimento de localização (LGPD), e busca de CEP real.
- Notificações e alertas de preço para "Seguir item" e "Seguir mercado" (precisa de push e backend).
- Termos de uso e política de privacidade (Fase 1 do roadmap).
- Code-splitting por rota (o bundle JS tem cerca de 195 kB gzip).
- Testes automatizados no CI (hoje há `npm run smoke` com Playwright contra o preview).
- Definição do nome final e ícone definitivo (os ícones atuais são gerados do logo provisório).
