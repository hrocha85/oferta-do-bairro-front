# Plano técnico de desenvolvimento — Oferta do Bairro

> Nome **provisório**. Plano escrito em 26/11/2026, **antes do código**: nada do backend foi implementado ainda.
> Fontes: ficha técnica no Google Doc ("Ficha Técnica — App Colaborativo de Ofertas de Mercados Locais", Seções 1 a 8, com as diretrizes jurídicas do Jeferson), o README desta PWA e a camada `src/data/repository.ts`.
> Preços de serviços: consultados nas páginas oficiais em 26/11/2026 (link ao lado de cada um). Onde não há fonte, está escrito **estimativa**. Valores em US$; converter pelo câmbio do dia.

---

## 1. Resumo

- **O que é:** app hiperlocal para o público 50+. A IA junta as ofertas que 5 a 10 mercados do bairro publicam (Instagram pela API oficial e site), a comunidade confirma com joinha, reporta "Acabou / Divergente" e manda foto, e ganha pontos e níveis sem valor em dinheiro.
- **Ponto de partida:** a PWA (Vite + React 19 + TS + MUI 9 + vite-plugin-pwa) já tem as 8 telas com dados fictícios. Toda leitura passa por `CatalogoRepository` e todo estado do usuário por `EstadoRepository` (localStorage). Ligar o backend é trocar essas duas classes e transformar as ações do `store.tsx` (`toggleJoinha`, `pontuar`, publicar contribuição) em chamadas à API.
- **Arquitetura recomendada:** **Supabase** (Postgres + PostGIS + Auth + Storage + Edge Functions em TypeScript + pg_cron) com a PWA estática no **Cloudflare Pages**, mapa com **MapLibre + OpenFreeMap**, extração com **DeepSeek** (`deepseek-flash`, com visão) e desfoque de rosto **no aparelho** (MediaPipe) antes do upload.
- **Custo estimado:** piloto quase de graça (US$ 0 a 10 por mês). No lançamento, cerca de **US$ 30 a 45 por mês** (Supabase Pro US$ 25 + DeepSeek + domínio). Detalhe na Seção 12.

---

## 2. Escopo: MVP x fases seguintes (alinhado à Seção 7 do doc)

| Fase | O que entra | O que fica de fora |
|---|---|---|
| **0. Fundação** (antes do código de produto) | Projeto Supabase (sbx e prod), schema, CI, app Meta configurado com a conta comercial do Henrique, termos de uso e política de privacidade redigidos com o Jeferson, busca no INPI | — |
| **1. MVP (validação rápida)** | Coleta diária pela IA (Instagram via API oficial + site) de **5 a 10 mercados**; Home com busca e lista de ofertas; mapa real simples; card com **Joinha** e **Reportar**; perfil básico com pontos e selo de boas-vindas; login simples; avisos jurídicos (preço informativo, selo de origem, "Imagem ilustrativa", canal de correção e remoção); painel de revisão das ofertas extraídas | Envio de fotos (fica escondido por *feature flag* até o desfoque estar pronto), comentários, push, alertas, níveis acima de 1 com peso de voto, portal do lojista, patrocinado |
| **2. Comunidade e gamificação completa** | Envio de foto com desfoque automático de rostos e pessoas + selo "Foto da comunidade"; comentários; cadastro de oferta pela comunidade; lista de compras sincronizada (hoje é local); seguir item/mercado e **alertas de preço** com push; os 5 níveis com peso de validação; conquistas; moderação comunitária (nível 5) | Prêmios ou sorteios (dependem de análise jurídica, Lei 5.768/71) |
| **3. Parcerias e sustentabilidade** | Portal do lojista para reivindicar o perfil; publicação de oferta oficial com um clique; autorização de logo e encarte; **impulsionamento marcado "Patrocinado"**; métricas para o lojista | — |

Por que o envio de foto sai do MVP: o doc já põe fotos na Fase 2, e o aviso "Rostos e pessoas são desfocados sozinhos" não pode ir ao ar sem a função (pendência 5 do README). A tela Contribuir continua no código, atrás de uma flag.

---

## 3. Arquitetura

### 3.1 Opções comparadas

| Critério | **A. Supabase** | **B. Firebase** | **C. NestJS + Postgres** |
|---|---|---|---|
| Banco | Postgres com PostGIS (raio, distância) e pg_trgm (busca sem acento, deduplicação) | Firestore (NoSQL). Consulta por raio exige geohash; busca textual e agregações (média do bairro, ranking) ficam fracas ou precisam de serviço externo | Postgres completo |
| Regras de pontos e anti-fraude | SQL + funções no banco (transação, `unique`), RLS por usuário | Cloud Functions + regras de segurança; contadores distribuídos para evitar contenção | Código NestJS, controle total |
| Auth | Pronto: Google, OTP por e-mail, telefone, anônimo | Pronto e muito bom (inclusive telefone) | Implementar (ou usar Auth de terceiros) |
| Storage de fotos | Incluído | Incluído | S3/R2 à parte |
| Jobs agendados | pg_cron + Edge Functions (Deno/TS) | Cloud Scheduler + Functions (exige plano Blaze) | Cron no servidor |
| Push | Web Push (VAPID) a partir de Edge Function | FCM grátis | Web Push / FCM |
| Operação | Gerenciado; quase nada de servidor | Gerenciado | Servidor para manter (VPS/Render/Fly), backups, atualizações |
| Custo inicial | Free (pausa após 1 semana sem uso) → Pro US$ 25/mês ([supabase.com/pricing](https://supabase.com/pricing)) | Spark grátis; Blaze sob demanda, com cota grátis diária ([firebase.google.com/pricing](https://firebase.google.com/pricing)) | **Estimativa** US$ 5 a 20/mês de VPS + banco gerenciado ou backup |
| Familiaridade do Henrique | TS/Node; SQL | Firebase (já conhece) | NestJS (já conhece) |

### 3.2 Recomendação: **A. Supabase**

1. **O domínio é relacional e geográfico:** ofertas por mercado, por produto canônico, por raio, comparação com a "média do bairro" e deduplicação por similaridade. Postgres + PostGIS + pg_trgm resolve isso em SQL, coisa que no Firestore vira código e índices extras.
2. **Anti-fraude precisa de transação e unicidade:** "um voto por pessoa por oferta", ledger de pontos e liberação por confirmadores são `unique` + função SQL atômica.
3. **Pouca operação e custo baixo:** Auth, Storage, cron e funções no mesmo lugar, sem servidor para manter.
4. **Sem amarra:** é Postgres comum. Se o produto crescer, dá para pôr um NestJS na frente do mesmo banco (opção C) sem migrar dados. O código de domínio (normalização, regras de pontos, prompts) fica em um pacote TypeScript compartilhado, reaproveitável num app Expo futuro.

Front continua sendo esta PWA (sem Expo no MVP: o público instala pelo link e o push web funciona no Android e no iPhone com o app na tela inicial). Expo entra só se a loja de apps virar requisito.

### 3.3 Desenho

```
[PWA React/MUI]  ──HTTPS──>  Supabase
  Cloudflare Pages             ├─ Auth (Google, código por e-mail)
  MapLibre + OpenFreeMap       ├─ Postgres + PostGIS + pg_trgm + RLS
  MediaPipe (desfoque local)   ├─ Storage (fotos já desfocadas, sem EXIF)
                               ├─ Edge Functions (TS): votar, contribuir, moderar, push, ingestão
                               └─ pg_cron: coleta diária, expiração, liberação de pontos
Edge Function "coletar" ──> Meta Graph API (Business Discovery, conta comercial do Henrique)
                        ──> sites dos mercados (respeitando robots.txt)
                        ──> DeepSeek API (extração JSON; chave só em secret do Supabase)
```

Repositório: manter este repo e acrescentar `supabase/` (migrations, seed fictício, functions) e `packages/dominio/` (regras puras com testes). Ambientes: **sbx** (Stripe/dados de teste, mercados fictícios) e **prod**, cada um com seu projeto Supabase.

---

## 4. Modelo de dados (Postgres)

Convenções: `id uuid`, `criado_em timestamptz`, textos em pt-BR, RLS ligada em todas as tabelas. Usuário comum só escreve pelas funções (`votar`, `contribuir`, `comentar`), nunca direto nas tabelas.

| Tabela | Campos principais | Observações |
|---|---|---|
| `bairros` | nome, cidade, uf, `centro geography(Point)`, raio_m | Ex.: Vila Esperança (fictício no sbx) |
| `mercados` | slug, nome, nome_curto, endereco, cep, `local geography(Point)`, telefone, whatsapp, instagram_username, site_url, horarios jsonb, status (`ativo`/`oculto`/`removido`), `permissao_logo` bool, logo_url, reivindicado_por, bairro_id | Sem logo sem permissão: usa a fachada ilustrada da Jéssica |
| `fontes` | mercado_id, tipo (`instagram`/`site`/`encarte_pdf`/`lojista`), identificador (username ou URL), base_legal (`api_oficial`/`autorizado_mercado`/`parceiro`), evidencia_autorizacao, robots_ok, ativa, cursor, ultima_coleta_em | Base legal obrigatória para ativar a fonte |
| `coletas` | fonte_id, iniciada_em, status, itens_lidos, itens_extraidos, tokens_entrada, tokens_saida, erro | Auditoria e custo |
| `publicacoes_brutas` | fonte_id, id_externo (media id do IG ou hash da URL), permalink, publicado_em, texto, hash_conteudo, processado_em, extracao jsonb | **Não guarda a imagem do post** (direito autoral); só texto, permalink e o resultado da extração |
| `produtos` | nome_canonico, marca, quantidade, unidade (`kg`/`g`/`l`/`ml`/`un`), categoria, imagem_ilustrativa_url, busca tsvector | Imagem de IA sempre com selo "Imagem ilustrativa" |
| `ofertas` | mercado_id, produto_id, titulo, preco, preco_anterior, condicoes (ex.: "leve 3 pague 2", "clube"), validade_inicio, validade_fim, status (`em_revisao`/`ativa`/`esgotada`/`expirada`/`removida`), origem (`instagram`/`site`/`lojista`/`comunidade`), score_confianca, patrocinada bool, criado_por (usuário, se comunidade) | Campo `origem` alimenta o selo de origem |
| `oferta_fontes` | oferta_id, publicacao_id, link, capturado_em | Uma oferta pode ter várias fontes (IG + site) |
| `votos` | oferta_id, usuario_id, tipo (`joinha`/`acabou`/`divergente`), peso (cópia do peso do nível no momento), preco_visto, device_hash, criado_em | `unique(oferta_id, usuario_id)`: uma posição por pessoa por oferta (pode trocar) |
| `fotos` | oferta_id, usuario_id, storage_path, largura, altura, rostos_detectados, pessoas_detectadas, desfoque_aplicado, exif_removido, status (`pendente`/`aprovada`/`rejeitada`), moderado_por | Só fotos aprovadas são públicas |
| `comentarios` | oferta_id, usuario_id, texto, status | Fase 2 |
| `perfis` | id (= auth.users), apelido, forma_titulo (`f`/`m`), bairro_id, status (`ativo`/`suspenso`), suspenso_ate, pontos_total (cache), nivel_id | Mínimo de dados (LGPD): sem CPF, sem endereço, sem coordenada precisa |
| `niveis` | id 1..5, nome_f, nome_m, min, max, peso_validacao | Caçador(a) de Ofertas Iniciante 0–99 (peso 1), Consumidor(a) Fiel 100–499 (1), Fiscal de Preço 500–1.499 (1,5), Guru da Economia 1.500–3.999 (2), Rei/Rainha das Ofertas 4.000+ (3) — Seção 4 do doc |
| `eventos_pontos` | usuario_id, tipo (`joinha`/`reporte_confirmado`/`comentario`/`foto_verificada`/`oferta_inedita`/`estorno`), pontos, referencia_id, status (`pendente`/`creditado`/`estornado`), criado_em, creditado_em | **Ledger**: o saldo é a soma dos creditados; nunca se edita saldo direto |
| `conquistas`, `usuario_conquistas` | Super Avaliador, Olho de Águia, Pioneiro da Manhã, Radar do Bairro, Fiscal de Estoque | Fase 2 |
| `seguidos`, `alertas_preco` | usuario_id + mercado_id ou produto_id, preco_max | Fase 2 |
| `listas_itens` | usuario_id, texto, feito | Fase 2 (no MVP a lista segue no aparelho) |
| `assinaturas_push` | usuario_id, endpoint, p256dh, auth | Fase 2 |
| `consentimentos` | usuario_id, tipo (`termos`/`privacidade`/`localizacao`/`notificacoes`/`aviso_foto`), versao, aceito_em, revogado_em | Prova de consentimento (LGPD) |
| `pedidos_remocao` | tipo (`correcao`/`remocao`/`ofensivo`/`direito_autoral`/`privacidade`), alvo_tipo, alvo_id, solicitante_nome, contato, e_mercado bool, descricao, status, resposta, prazo, resolvido_por | Canal do mercado e de denúncia; aberto sem login |
| `moderacao_log` | ator, acao, alvo, motivo, criado_em | Auditoria de tudo que muda status |
| `campanhas_patrocinadas` | mercado_id, oferta_id, inicio, fim, raio_m, valor | Fase 3; oferta ligada exibe "Patrocinado" |

Mapeamento para a PWA: `Mercado`, `Oferta`, `Nivel`, `Conquista` e `Atividade` de `src/data/types.ts` viram *views* (`v_ofertas_ativas`, `v_mercados_proximos`, `v_minhas_atividades`). `distanciaM` é calculada no cliente a partir do bairro ou do GPS (não guardamos a posição do usuário). `mediaBairro` vem de uma *view* materializada atualizada pela coleta.

---

## 5. Pipeline de ingestão de ofertas

### 5.1 Fontes e base legal
- **Instagram:** só **Instagram Graph API / Business Discovery**, chamada com a conta comercial do Henrique (`GET /{ig-user-id}?fields=business_discovery.username(<mercado>){media{caption,media_type,media_url,permalink,timestamp,children{media_url}}}`), permissões `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement` ([doc Meta](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery)). Só funciona para perfis **Business ou Creator**. **Nunca scraping.**
- **Limite:** Business Discovery segue o Platform Rate Limit (200 chamadas por hora × usuários ativos do app; [doc Meta](https://developers.facebook.com/docs/graph-api/overview/rate-limiting/)). Para 10 mercados, 1 ou 2 coletas por dia ficam muito abaixo disso.
- **Stories não vêm pela Business Discovery.** O doc diz que as promoções saem primeiro nos Stories. Saídas legais: (a) o mercado autoriza o app com o próprio login do Instagram (aí `/stories` da conta dele funciona); (b) o mercado manda o encarte por WhatsApp/formulário (Fase 3, portal do lojista). Sem isso, o MVP cobre feed e Reels.
- **Site / encarte digital:** fetch com User-Agent identificado, checagem de `robots.txt` antes de cada coleta, respeito aos termos do site, `ETag`/`If-Modified-Since`, no máximo 1 requisição por segundo por domínio. PDF de encarte: OCR (DeepSeek OCR, US$ 0,225 por 1.000 páginas, [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing)).
- Cada fonte só é ativada com `base_legal` preenchida.

### 5.2 Fluxo
1. **pg_cron** dispara 2 vezes ao dia (6h e 12h, horário de Brasília) a função `coletar` para cada fonte ativa.
2. Lê publicações novas desde o `cursor`, grava em `publicacoes_brutas` (texto, permalink, hash). Deduplica por `id_externo` e `hash_conteudo`.
3. **Extração com LLM:** `deepseek-flash` (tem visão e saída JSON) recebe a legenda e, se houver, a imagem do post **só em memória** (não fica armazenada). Prompt em pt-BR, temperatura 0, saída validada com zod:
   `itens[]: { produto, marca?, quantidade?, unidade?, preco, preco_anterior?, condicoes?, validade_inicio?, validade_fim?, categoria, confianca 0–1 }`.
   Regras: preço em R$ com vírgula, nada inventado (campo ausente = nulo), ignorar posts sem preço.
   A chave vem de `DEEPSEEK_API_KEY` nos *secrets* das Edge Functions; nunca em log, nunca no front.
4. **Validação:** preço > 0 e dentro de uma faixa plausível por categoria; produto com pelo menos 2 caracteres úteis; validade não anterior à publicação.
5. **Normalização:** minúsculas, sem acento (`unaccent`), unidades padronizadas (`1kg`, `1.000 g` → `1 kg`), casamento com `produtos` por similaridade (`pg_trgm` ≥ 0,6 + mesma unidade); se não casar, cria produto novo.
6. **Deduplicação:** mesma chave `(mercado, produto, quantidade, preço)` com validade sobreposta = mesma oferta; só acrescenta a nova fonte em `oferta_fontes` (ex.: viu no IG e no site). Preço diferente para o mesmo produto e mercado: a mais recente vale e a anterior expira.
7. **Validade:** usa `validade_fim` extraída; sem data, padrão **até o fim do dia seguinte** para post de feed ("oferta do dia" = fim do dia; "fim de semana" = domingo 23h59). Job de hora em hora marca `expirada`. Reporte "Acabou" confirmado marca `esgotada`.
8. **Revisão humana:** no início, **100% das ofertas extraídas passam pelo painel** (aprovar/editar/descartar em 1 toque). Depois de 2 semanas com taxa de acerto medida, publica direto quando `confianca ≥ 0,85` e a fonte é oficial; o resto continua na fila.
9. **Score de confiança** (Seção 2.3 do doc): `score = base_fonte (oficial 0,7; comunidade 0,4) + 0,1 × joinhas ponderados − 0,15 × reportes ponderados`, limitado a 0–1. Ordena a lista e decide o selo "Confirmada pelos vizinhos".

**Custo de LLM (estimativa):** 10 mercados × ~10 posts/dia × ~3 mil tokens de entrada (com imagem) e ~600 de saída ≈ 9 M de entrada e 1,8 M de saída por mês. No preço de pico do `deepseek-flash` (US$ 0,30 por 1 M de entrada sem cache e US$ 1,20 por 1 M de saída, [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing)) dá **cerca de US$ 5 por mês**; rodando fora do pico (as 6h de Brasília já são fora do pico), cai pela metade. A cobrança de tokens de imagem pode mudar a conta: medir na primeira semana.

---

## 6. Gamificação e anti-fraude

### 6.1 Pontos (Seção 4 do doc) e quando são liberados

| Ação | Pontos | Quando entra no saldo |
|---|---|---|
| Joinha | +2 | **Pendente**; credita quando a oferta chega ao fim da validade sem ser derrubada por reportes (ou após 24 h sem reportes contrários) |
| Reporte "Acabou/Divergente" | +3 | Quando o reporte é **confirmado** (regra abaixo) |
| Comentário útil | +5 | Após 24 h sem denúncia procedente (Fase 2) |
| Foto da gôndola verificada | +15 | Quando a foto é aprovada **e** a oferta recebe confirmação (Fase 2) |
| Oferta inédita aprovada | +25 | Quando a oferta da comunidade é confirmada (Fase 2) |

### 6.2 Quantos confirmadores: **proposta = 3 confirmações ponderadas, de pelo menos 2 pessoas diferentes**
- Peso de cada voto = peso do nível (1; 1; 1,5; 2; 3, Seção 4 do doc).
- Uma oferta da comunidade, uma foto ou um reporte "Acabou" é **confirmado** quando a soma dos pesos dos votos concordantes chega a **3**, com **no mínimo 2 contas distintas** além do autor, dentro de **48 h**.
- Assim, 3 iniciantes confirmam; ou 1 Guru (2) + 1 iniciante (1); mas um Rei/Rainha (3) sozinho **não** confirma — precisa de mais alguém.
- Votos contrários subtraem. Se o lado contrário chegar a 3 primeiro, a contribuição é derrubada e quem confirmou o lado errado não ganha.
- Motivo do valor: com 5 a 10 mercados e poucos usuários no piloto, exigir 5 pessoas travaria tudo; 2 pessoas distintas já barra a fraude de uma conta só. Revisar o número quando houver mais de 200 usuários ativos por semana.

### 6.3 Regras anti-fraude
- **Sem auto-validação:** autor não vota na própria oferta/foto (regra da Seção 4).
- **Um voto por pessoa por oferta** (`unique`); trocar o voto não soma pontos de novo.
- **Tetos diários:** no máximo 40 pontos por dia vindos de joinhas e no máximo 5 votos pontuados por mercado por dia (Seção 4: "limite diário por validações repetidas no mesmo estabelecimento").
- **Conta nova:** votos de contas com menos de 24 h contam para o score, mas os pontos só creditam depois desse prazo; peso 0,5 até a conta ter 3 votos confirmados.
- **Sinais de conluio:** `device_hash` (hash do identificador da instalação, sem dado pessoal) repetido entre contas, mesmo par de contas sempre confirmando um ao outro, rajadas de votos. Esses votos vão para revisão e não pontuam.
- **Estorno e suspensão:** foto ou oferta falsa confirmada pela moderação estorna os pontos ligados (evento `estorno`) e suspende por 7 dias; reincidência, 30 dias (Seção 4).
- **Sem dinheiro:** pontos, níveis e selos não valem dinheiro, não se trocam por produto e não há sorteio. A "elegibilidade para recompensas/parcerias locais" do nível 5 fica **desligada** até análise jurídica (Lei 5.768/71).
- Todo cálculo é no servidor (função SQL `votar` com transação). O front só mostra.

---

## 7. Desfoque de rostos e pessoas (Fase 2)

**Decisão: desfocar no aparelho, antes do upload, e checar de novo no servidor/moderação.**

- **No cliente:** MediaPipe Tasks Vision (WASM, roda no navegador) com **Face Detector** (rostos) e **Object Detector** (classe "person", para corpos inteiros). Desenha a foto num `canvas`, aplica desfoque forte (ou pixelização) nas caixas detectadas com margem de 20%, reduz para no máximo 1.280 px e exporta JPEG. Exportar pelo canvas **remove o EXIF** (inclusive a localização GPS da foto).
- **Por que no cliente:** a foto original com rostos **nunca sai do celular** (minimização de dados da LGPD) e não custa servidor. Modelos são baixados uma vez e ficam no cache do service worker.
- **Pré-visualização obrigatória:** a pessoa vê a foto já desfocada e pode tocar em uma área para desfocar mais antes de enviar.
- **Rede de segurança:** a foto chega com status `pendente`; a função `contribuir` recusa arquivo com EXIF de GPS. No piloto, toda foto passa pela moderação humana antes de aparecer. Se o volume crescer, acrescentar uma checagem automática no servidor (detector de rosto num worker Node) antes da fila.
- **Aviso antes do envio** (texto do Jeferson): o que pode e não pode fotografar, que a foto será pública e a responsabilidade pelo conteúdo. Aceite registrado em `consentimentos` (`aviso_foto`, versão do texto).
- Selo "Foto da comunidade" sempre visível na foto publicada.

---

## 8. Geolocalização e mapa

- **Mapa:** **MapLibre GL JS** (open source) com tiles vetoriais do **OpenFreeMap**: uso comercial permitido, sem limite de visualizações, sem chave nem cookies; exige atribuição ao OpenStreetMap ([openfreemap.org](https://openfreemap.org/)). Custo: **US$ 0** (doação opcional).
- **Plano B** se o OpenFreeMap ficar instável (não tem SLA): Stadia Maps Starter US$ 20/mês, com 1 M de créditos e uso comercial ([stadiamaps.com/pricing](https://stadiamaps.com/pricing)), ou hospedar PMTiles do bairro no Cloudflare R2. O MapTiler gratuito **não** serve, porque não permite uso comercial ([maptiler.com/cloud/pricing](https://www.maptiler.com/cloud/pricing/)).
- **Estilo:** cores da paleta (azul #1450B4, laranja #F7861E), pinos grandes com o número de ofertas, como na tela 3.
- **Localização do usuário:** por padrão, **bairro/CEP** digitado (o CEP vira bairro por uma consulta simples; os mercados já têm coordenada cadastrada). GPS é **opcional**, com explicação em linguagem simples e consentimento específico registrado. A posição é usada só no aparelho para calcular distância e **não é enviada nem guardada** no servidor.
- **Cadastro dos mercados:** coordenadas e horários cadastrados à mão no painel (5 a 10 mercados), sem geocodificação paga.
- **Rota:** "Traçar rota" abre o Google Maps ou o app de mapas do celular por link (sem API paga).

---

## 9. Autenticação simples para 50+

- **Navegar sem login:** Home, busca, mapa, detalhe e lista funcionam sem conta.
- **Login só para participar** (joinha, reportar, foto, comentário), em uma tela com 2 botões grandes:
  1. **"Entrar com Google"** (a maioria dos Android já tem conta Google).
  2. **"Receber código por e-mail"**: código de **6 dígitos** (não link mágico, porque o link abre em outro navegador e tira a pessoa da PWA). E-mail pelo SMTP próprio no Resend (grátis até 3.000 e-mails/mês e 100/dia, [resend.com/pricing](https://resend.com/pricing)).
- **Sessão longa:** a pessoa não precisa entrar de novo (refresh token renovado em silêncio). Sem senha.
- Depois do primeiro login: só apelido e a forma do título (Caçadora/Caçador). Nada de CPF, telefone ou data de nascimento.
- **Fase 2 (avaliar):** código por WhatsApp/SMS, que é o mais natural para o público, mas tem custo por mensagem (WhatsApp Cloud API cobra por mensagem de autenticação; SMS cobra por envio via Twilio ou similar). Decidir com dados do piloto.
- Exclusão de conta pelo próprio app (LGPD), apagando perfil, votos pessoais anonimizados e fotos.

---

## 10. Notificações (Fase 2)

- **Web Push com VAPID** enviado por Edge Function (biblioteca `web-push`), custo zero. Funciona no Android (Chrome) e no iPhone com iOS 16.4 ou superior **somente com o app adicionado à tela inicial**: por isso a PWA vai ensinar, com ilustração, a "Adicionar à tela inicial".
- **Gatilhos:** item seguido entrou em oferta; alerta de preço atingido; mercado seguido publicou ofertas do dia (1 resumo por dia, às 8h); sua foto/oferta foi confirmada (+pontos).
- **Regras:** pedir permissão só depois de a pessoa seguir algo (nunca na abertura), no máximo 2 avisos por dia, horário silencioso das 21h às 8h, desligar por tipo no Perfil. Consentimento registrado.
- **Fallback sem push:** sino "Novidades" dentro do app; e-mail semanal opcional.

---

## 11. Moderação

- **Painel de admin** (rota `/admin` na mesma PWA, só para contas com papel `moderador`): filas de **ofertas extraídas**, **fotos pendentes**, **denúncias e pedidos de remoção**, **contas suspeitas**. Cada ação em 1 toque, com motivo, gravada em `moderacao_log`.
- **Automático:** lista de palavras proibidas e checagem de comentário por LLM (ofensivo, dados pessoais, propaganda) antes de publicar; fotos sem desfoque detectado onde há rosto voltam para a fila.
- **Pedido do mercado (correção ou remoção):** formulário aberto sem login em cada oferta e no perfil do mercado ("Sou do mercado e quero corrigir ou remover"). A oferta contestada fica **oculta na hora** até a análise. Meta de resposta: 2 dias úteis.
- **Comunidade:** no nível 5 (Rei/Rainha), acesso a uma fila comunitária (votos com peso 3), sem poder de excluir conta (Fase 2).
- **Quem modera no piloto:** o Henrique ou alguém indicado por ele (pergunta aberta).

---

## 12. Hospedagem e custos mensais

| Item | Piloto (até ~500 usuários) | Lançamento (até ~5 mil usuários) | Fonte |
|---|---|---|---|
| Supabase | US$ 0 (Free: 500 MB de banco, 1 GB de arquivos, 50 mil usuários ativos/mês; **pausa após 1 semana sem uso**, sem backup diário) | **US$ 25** (Pro: 8 GB de disco, 100 GB de arquivos, 250 GB de tráfego, backup diário de 7 dias) | [supabase.com/pricing](https://supabase.com/pricing) |
| Front (PWA estática) | US$ 0 (Cloudflare Pages Free: 500 builds/mês) | US$ 0 | [developers.cloudflare.com/pages/platform/limits](https://developers.cloudflare.com/pages/platform/limits/) |
| Mapa | US$ 0 (OpenFreeMap) | US$ 0 (plano B: Stadia US$ 20) | [openfreemap.org](https://openfreemap.org/), [stadiamaps.com/pricing](https://stadiamaps.com/pricing) |
| LLM (DeepSeek) | ~US$ 2 a 5 (**estimativa**, Seção 5) | ~US$ 5 a 15 (**estimativa**, até 30 mercados) | [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing) |
| E-mail do código de login | US$ 0 (Resend Free, 100/dia) | US$ 0 a 20 (Pro se passar de 3.000/mês) | [resend.com/pricing](https://resend.com/pricing) |
| Instagram Graph API | US$ 0 (a Meta não cobra pela API; o custo é limite de chamadas e aprovação) | US$ 0 | [doc Meta](https://developers.facebook.com/docs/graph-api/overview/rate-limiting/) |
| Push (Web Push) | US$ 0 | US$ 0 | — |
| Domínio .com.br | **estimativa** ~R$ 40 por ano (conferir no Registro.br) | idem | — |
| **Total** | **~US$ 2 a 10 por mês** | **~US$ 30 a 45 por mês** (+ US$ 20 se precisar do mapa pago) | — |

Fora da mensalidade: registro de marca no INPI (taxas da tabela do INPI, por classe; classes 9, 35 e 42 sugeridas no doc) e eventual revisão jurídica. Recomendo ir para o Supabase Pro **antes** do lançamento público, por causa do backup e da pausa por inatividade.

---

## 13. Itens jurídicos → funcionalidades

| Diretriz (Jeferson / doc) | Como vira funcionalidade | Fase |
|---|---|---|
| Instagram só pela API oficial da Meta ou com autorização do mercado; nunca scraping | `fontes.base_legal` obrigatória; coletor só chama Graph API (Business Discovery) com a conta comercial do Henrique; não existe código de scraping | 1 |
| Sites: termos de uso e robots.txt | Checagem de `robots.txt` antes de cada coleta, User-Agent identificado, limite de 1 req/s | 1 |
| Só produto, preço e validade, com link para a fonte (Lei 9.610/98) | Coletor não guarda imagem de post; oferta mostra botão "Ver no Instagram/Site" com o permalink (`oferta_fontes.link`) | 1 |
| Logo e encarte só com permissão (Leis 9.610/98 e 9.279/96) | `mercados.permissao_logo`; sem permissão, fachada ilustrada; encarte nunca exibido | 1 |
| Aviso de preço informativo | Linha fixa no card e no detalhe: "Preço informativo, pode mudar. Confirme na loja." | 1 |
| Selo de origem | Selo Instagram / Site / Comunidade / Mercado (lojista) a partir de `ofertas.origem` | 1 |
| Canal para o mercado pedir correção ou remoção; denúncia de conteúdo ofensivo | Formulário `pedidos_remocao` sem login, oculta a oferta na hora, fila no painel | 1 |
| Selo "Imagem ilustrativa" nas fotos de IA | Selo automático para `produtos.imagem_ilustrativa_url` (já existe na PWA) | 1 |
| Selo "Foto da comunidade" | Selo automático em `fotos` aprovadas (já existe na PWA) | 2 |
| Aviso antes do envio de foto | Tela de aviso com aceite versionado (`consentimentos`) | 2 |
| Desfoque automático de rostos e pessoas | MediaPipe no aparelho + moderação (Seção 7); texto do aviso só aparece quando a função existir | 2 |
| LGPD: política de privacidade e termos | Páginas `/privacidade` e `/termos`, aceite no primeiro login, versão registrada | 1 |
| LGPD: consentimento para GPS | Pedido específico com explicação; posição não sai do aparelho; bairro/CEP como padrão | 1 |
| LGPD: mínimo de dados, exclusão | Perfil só com apelido; "Apagar minha conta" no Perfil; fotos sem EXIF | 1 |
| Gamificação sem dinheiro (Lei 5.768/71) | Pontos sem conversão; recompensas do nível 5 desligadas até análise | 1 |
| Impulsionado = "Patrocinado" (CDC art. 36) | `ofertas.patrocinada` → selo "Patrocinado" fixo e visível, nunca removível pelo lojista | 3 |
| Checagem de INPI antes de divulgar o nome | Tarefa da Fase 0; nome trocável em `vite.config.ts`, `index.html` e `Logo` | 0 |

---

## 14. Cronograma por fases (estimativa, 1 desenvolvedor com o Antigravity)

| Semana | Entregável testável |
|---|---|
| **Fase 0 — S1** | Projeto Supabase sbx criado; migrations do schema da Seção 4 com seed fictício (Vila Esperança); `packages/dominio` com testes das regras de pontos e confirmação; CI rodando lint, tipos, build e testes. **Teste:** `supabase db reset` + testes verdes. Em paralelo: app Meta configurado, minuta de termos e política com o Jeferson, busca no INPI |
| **Fase 1 — S2** | `CatalogoSupabase` implementando `CatalogoRepository`; Home, busca e perfil do mercado lendo do banco. **Teste:** smoke atual passando contra o sbx |
| **S3** | Login (Google + código por e-mail), função `votar` com regras anti-fraude, ledger de pontos, perfil com saldo real. **Teste:** 2 contas de teste; auto-voto bloqueado; teto diário; confirmação com 2 pessoas |
| **S4** | Coletor: Business Discovery + site + extração DeepSeek + deduplicação + validade + painel de revisão. **Teste:** 3 mercados reais com autorização, ofertas aparecem para revisão em até 1 h após a coleta |
| **S5** | Mapa MapLibre + OpenFreeMap, consentimento de GPS, avisos jurídicos, formulário de correção/remoção, páginas de termos e privacidade. **Teste:** checklist da Seção 13 (Fase 1) item por item |
| **S6** | Piloto fechado com 5 a 10 mercados e 20 a 50 vizinhos convidados (sbx → prod com ok do Henrique). **Teste:** métricas de acerto da extração e de uso |
| **Fase 2 — S7 a S10** | Foto com desfoque no aparelho + fila de moderação; comentários; oferta da comunidade; lista sincronizada; seguir/alertas com Web Push; 5 níveis com peso; conquistas. **Teste:** foto com rosto chega desfocada e sem EXIF; alerta chega no Android e no iPhone instalado |
| **Fase 3 — S11 a S14** | Portal do lojista (reivindicar perfil com verificação), publicar oferta oficial, autorização de logo, patrocinado. **Teste:** lojista de teste publica oferta com selo "Mercado" e campanha aparece como "Patrocinado" |

Cada entregável sai em branch própria a partir de `main`, com PR; merge e deploy só com o ok do Henrique.

---

## 15. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Mercados sem conta Business/Creator no Instagram ou só com Stories | Coleta vazia | Pedir ao mercado para converter a conta (é grátis) ou autorizar o app; portal/WhatsApp do lojista na Fase 3 |
| Mudança de regras ou limites da Meta; necessidade de App Review | Coleta parada | Uso só com a conta própria do Henrique (menor exigência); cache diário; site como segunda fonte; verificar se o app precisa de Business Verification |
| Extração errada de preço pela IA | Perda de confiança e risco de CDC | Revisão humana 100% no início, validação de faixa, aviso de preço informativo, score e reportes |
| Fraude na gamificação (contas falsas) | Ranking e confiança distorcidos | Seção 6: 2 pessoas distintas, tetos, conta nova com peso menor, estorno |
| Foto com rosto que o detector não pega | LGPD | Pré-visualização com desfoque manual, moderação humana antes de publicar no piloto |
| Público 50+ não conclui login ou não instala a PWA | Baixa participação | Navegar sem conta, 2 botões grandes, código de 6 dígitos, tutorial ilustrado de "Adicionar à tela inicial", teste de usabilidade com 5 pessoas 50+ na S5 |
| Push no iPhone exige app na tela inicial | Alertas não chegam | Sino "Novidades" e e-mail opcional |
| OpenFreeMap sem SLA | Mapa fora do ar | Plano B Stadia ou PMTiles próprios |
| Supabase Free pausa sem uso | App fora do ar no piloto | Pro antes do lançamento público |
| Nome sem registro no INPI | Troca de marca depois do lançamento | Busca no INPI na Fase 0; nome centralizado em 3 arquivos |
| Mercado pede remoção em massa | Menos ofertas | Abordagem de parceria antes de cadastrar; resposta rápida no canal |

---

## 16. Perguntas abertas para o Henrique

1. **Nome:** qual dos 6 nomes da Seção 8 vai para a busca no INPI primeiro? "Oferta do Bairro" segue como provisório.
2. **Bairro e mercados do piloto:** qual bairro e quais 5 a 10 mercados? Eles têm Instagram comercial (Business/Creator)? Algum já topa autorizar por escrito?
3. **Conta Meta:** qual conta comercial do Instagram e qual Página do Facebook vamos usar no app da Meta? Você tem o Business Manager verificado?
4. **Confirmadores:** aprova a regra de **3 confirmações ponderadas, de pelo menos 2 pessoas diferentes, em 48 h** para liberar pontos e confirmar reportes?
5. **Arquitetura:** aprova Supabase (em vez de Firebase ou NestJS) e Cloudflare Pages para o front?
6. **Login:** Google + código por e-mail no MVP está bom, ou quer código por WhatsApp/SMS desde o início (tem custo por mensagem)?
7. **Fotos no MVP:** concorda em deixar o envio de foto para a Fase 2 (junto com o desfoque), como está no roadmap do doc?
8. **Moderação:** quem revisa as ofertas extraídas e as fotos no piloto? Quanto tempo por dia dá para dedicar?
9. **Validade padrão:** oferta sem data no post vale até o fim do dia seguinte. Está bom?
10. **Recompensas do nível 5:** ficam desligadas até o Jeferson analisar (Lei 5.768/71)?
11. **Conquistas:** terão forma feminina e masculina, como os níveis?
12. **Imagens de IA:** quem gera a biblioteca de imagens ilustrativas por produto (Google Flow pela Jéssica)?
13. **Hospedagem e domínio:** usamos sua conta Cloudflare e um domínio novo .com.br, ou um subdomínio da UpBase? Supabase em conta nova ou na organização existente?
14. **Monetização:** o patrocinado (Fase 3) é a única fonte de receita prevista, ou há plano de assinatura para lojista?
15. **Loja de apps:** a PWA basta no início, ou precisa estar na Play Store/App Store (aí entra Expo ou TWA)?
