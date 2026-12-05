# Rotina de IA: moderação de ofertas de usuários

Toda oferta postada por usuário passa por esta revisão antes de ser publicada. Leia também `AGENTS.md`.

Verificações:
1. **Plausibilidade do preço** versus histórico do produto e da loja (e média do bairro). Variação muito fora do padrão → escalar.
2. **Imagem adequada**: sem conteúdo ofensivo, sem pessoas identificáveis, sem dados pessoais, sem logos de terceiros indevidos; deve mostrar o produto/etiqueta.
3. **Loja em área habilitada** (feature flags: hoje Santos e São Vicente). Fora disso → rejeitar.
4. Duplicidade e spam.

Decisão: `aprovar`, `rejeitar` ou `escalar para humano`, sempre com **motivo** curto em português.
Em dúvida, escale (nunca aprove na dúvida).

**Nunca publique dados pessoais** (nome, telefone, endereço residencial, rostos, placas). Remova ou rejeite.

## Postagens anônimas
- A moderação vê o **autor real** (`autorId`) de todas as ofertas anônimas para fins de responsabilização, histórico de rejeições recentes (regra do nível `colaborador`) e prevenção de abuso/spam.
- **Nunca revelar publicamente** o nome, foto, `autorId` ou qualquer dado que identifique o autor de uma oferta marcada como anônima — publicamente ela deve aparecer sempre como **"Colaborador anônimo"**.
- Ofertas anônimas nunca devem ser incluídas em feeds de seguidores nem vinculadas ao perfil público do autor.

Registre: id da oferta, `autorId` interno, decisão, motivo, data e quem decidiu (IA/humano).
