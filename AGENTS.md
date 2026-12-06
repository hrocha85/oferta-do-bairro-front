# AGENTS.md — Oferta do Bairro (instruções para IAs)

Leia este arquivo antes de qualquer alteração. Humano responsável: Henrique Rocha.

## Stack e mapa de pastas
Vite + React 19 + TypeScript, MUI/Emotion, react-router-dom, PWA (vite-plugin-pwa).

- `src/theme/tokens.ts` — **fonte única** dos design tokens (cores, fontes, raios, espaçamentos, sombras).
- `src/theme/theme.css` — variáveis CSS **geradas** (`npm run tema:css`); carregado uma vez em `main.tsx`.
- `src/theme.ts` — tema MUI (usa os tokens). `src/skeuo.css` — utilitários esqueumórficos (usam `var(--...)`).
- `src/config/` — feature flags (`featureFlags.ts`, `featureFlagsLoader.ts`, `useFeatureFlag.tsx`).
- `src/auth/` — login (AuthContext). `src/data/` — repositório, store, tipos, mocks. `src/screens/`, `src/components/`, `src/art/`.
- `docs/ia/` — rotinas de IA (`coleta-precos.md`, `moderacao.md`). `scripts/` — utilitários.

## Comandos
- `npm run dev` — desenvolvimento. `npm run build` — `tsc -b && vite build` (deve passar antes de commitar).
- `npm run tema:css` — regenera `theme.css` após mudar `tokens.ts`.
- Instalação: `npm install --force --no-package-lock` (nunca commitar mudanças em lockfile).

## Regras de git
- Um assunto por branch, sempre criada a partir da `main`.
- Push e PR **somente com o ok do Henrique**.
- Antes de push: `git fetch` + merge da base. Conflito: resolver manualmente, **nunca force push**.
- Não mexer em working trees de outras branches.

## Regras de produto
- O app é **apenas informativo**: não vende nada.
- Componente de aviso (`AvisoResponsabilidade`) em **todas** as telas, com o texto exato:
  "Imagens de produtos meramente ilustrativas. Preços e ofertas vêm das lojas e dos usuários, que respondem pelo que publicam. Confira sempre na loja: vale o preço praticado por ela. Sem vínculo com as lojas e marcas citadas."
- Imagens são ilustrativas; **nunca** usar logos reais de lojas.
- Toda oferta postada por usuário vai para **revisão** (`emRevisao`).
- Postagem anônima: usuário escolhe publicar com perfil (nome+foto) ou anônimo (pode salvar padrão no Perfil). Oferta anônima exibe **"Colaborador anônimo"** publicamente, guarda o `autorId` internamente apenas para moderação (nunca revelar publicamente), nunca aparece em feeds de seguidos e autores anônimos não podem ser seguidos.
- Selo **"Verificado"**: exibido em perfis e ofertas públicas de usuários nível `colaborador` (quando `seloVerificado` ativa). Regra de promoção a `colaborador`: automática após `N` ofertas aprovadas sem rejeições recentes (`N` = `ofertasParaColaborador` nas flags, padrão `10`) ou manual por moderador.
- Perfil público de colaborador (`/colaborador/:id`) e botão Seguir/Seguindo (exige login) + aba "Seguindo" na Home (controlados por `seguirColaboradores`).
- Somente usuários cadastrados adicionam lojas.
- Área de lançamento: **apenas Santos e São Vicente** (flags).
- Parte legal: **HR Rocha Consultoria**; **sem endereço** em Termos/Política.
- Sempre usar os tokens do tema e as feature flags; **nunca** hardcode de cor, sombra, fonte, cidade ou permissão.

## Feature flags (`src/config`)
- `featureFlags.ts`: tipos `UserLevel`, `Permission`, `Location`, `FeatureFlags` e `STATIC_FLAGS` (fallback).
- Cidades: Santos 3548500 e São Vicente 3551009 (enabled); Guarujá 3518701 e Praia Grande 3541000 (desabilitadas). Para adicionar, inclua em `locations` com `enabled: false`/`true`. Lojas têm `cidadeIbge` (padrão Santos); lojas/ofertas de cidades desabilitadas são filtradas em `data/store.tsx`.
- Níveis: `visitante`, `cadastrado`, `colaborador`, `moderador`, `admin`. Permissões: `verOfertas`, `verDetalhe`, `salvarLista`, `postarOferta`, `adicionarLoja`, `moderar`, `gerenciarFlags`.
  - visitante: só `verOfertas` (lista; detalhe/salvar pedem login). cadastrado e colaborador: todas exceto `moderar`/`gerenciarFlags`. moderador: + `moderar`. admin: tudo.
- Comunidade e perfil: `postagemAnonima` (`true`), `seguirColaboradores` (`true`), `seloVerificado` (`true`) e `ofertasParaColaborador` (padrão `10`). Helpers: `ehColaborador(flags, dados)` e `temSeloVerificado(flags, dados)`.
- Hooks: `usePermission(perm)`, `usePermissions()` (`can`, `guard(perm, acao, motivo)`), `useUserLevel()` (deslogado = visitante, logado = cadastrado ou `user.nivel`), `useFeatureFlags()`.
- API futura: `loadFeatureFlags()` lê `VITE_FLAGS_URL`; sem URL ou com erro usa `STATIC_FLAGS`.

## Rotinas de IA
Coleta de preços: `docs/ia/coleta-precos.md`. Em cada oferta, `campanha` é o nome publicado pela loja (encarte, reel, banner), exatamente como escrito; vazio se a fonte não trouxer nome. Preço de clube é campo separado. Moderação: `docs/ia/moderacao.md`.
