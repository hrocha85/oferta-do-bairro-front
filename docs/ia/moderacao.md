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
Registre: id da oferta, decisão, motivo, data e quem decidiu (IA/humano).
