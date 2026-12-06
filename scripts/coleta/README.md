# Coleta Varandas (Clube Daré)

Script: `varandas.py`. Só lê páginas públicas. Não faz login, não chama `/api/` da loja (robots e token de integração da Folheteria) e não abre `/Catalogos/` do Tiendeo.

```bash
# Encarte DARE ESPECIAL (Clube Varandas DARE)
python3 scripts/coleta/varandas.py --saida <dir>/varandas.json

# Também percorre o sitemap e o HTML público de cada produto da loja online
# (preços da loja virtual, distintos do clube; leva ~25 min). Usar na rotina das 19h.
python3 scripts/coleta/varandas.py --saida <dir>/varandas.json --com-loja-online
```

A saída `varandas.json` é uma **lista compacta** no formato de `public/dados/ofertas.json` / pacote da rotina:

- `id` estável (`varandas-…-clube` no encarte; `varandas-online-{idDoProduto}` na loja virtual)
- `mercadoIds` das 6 lojas Varandas de Santos já cadastradas em `lojas.json` (`varandas-campo-grande`, `varandas-saboo`, `varandas-alexandre-martins`, `varandas-marape`, `varandas-afonso-pena`, `emporio-varandas-embare`)
- `fonte`: `"Site"`, `origem`: `"varandas"`
- `coletadoEm` e `primeiraVezEm` em ISO com offset `-03:00` (na primeira coleta os dois são iguais)
- `validade` em `dd/mm` (fim), mais `validadeInicio`/`validadeFim` em `YYYY-MM-DD`
- `campanha`: `"DARE Especial"` **somente** nas ofertas do encarte do clube (nome publicado pela loja). Não inventar campanha para a loja online.
- `precoClube`, `exigeClube` (`"Clube Daré"`), `cashbackClube` no encarte
- `lojaOnline: true` nas ofertas da loja virtual (selo no app: "Preço da loja online")
- `preco`, `precoDe`, `mediaBairro` (igual a `preco` quando não há média de bairro), `categoria`, `foto: "ia"`, `fonteUrl`, `unidade`, `marca`, `observacao`, `confianca`, `imagemLojaUrl` quando houver
- `confirmacoes: 0`

O resumo (totais, bloqueios, meta) vai para `<stem>-resumo.json` e para o stderr. Não entra no pacote do app.

## Como a rotina deve mesclar `varandas.json` no pacote do dia

Não importe e não faça commit de dados neste repositório: a rotina das 19h coleta e publica.

1. Rodar `python3 scripts/coleta/varandas.py --saida <dir-do-dia>/varandas.json --com-loja-online`.
2. Carregar o `ofertas.json` do pacote do dia (o mesmo que `preparar-dados-publicos.mjs` lê).
3. Remover as ofertas com `origem == "varandas"` (substituição completa da coleta anterior do Varandas).
4. Para cada oferta nova de `varandas.json`: se o pacote **anterior** (ou as linhas recém-removidas) tiver o mesmo `id` **e** o mesmo `preco`, copie o `primeiraVezEm` antigo; senão use o `primeiraVezEm` (igual a `coletadoEm`) que o script emitiu.
5. Concatenar as ofertas novas no pacote. Não alterar `lojas.json` (as 6 lojas já estão lá).
6. Rodar `node scripts/preparar-dados-publicos.mjs` (com `ODB_DATA_DIR` apontando para o pacote). O script repassa `precoClube`, `exigeClube`, `cashbackClube` e `lojaOnline` e os inclui na chave de deduplicação, para não fundir clube e loja online.
