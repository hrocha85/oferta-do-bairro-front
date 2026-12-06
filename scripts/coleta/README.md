# Coleta Varandas (Clube Daré)

Script: `varandas.py`. Só lê páginas públicas. Não faz login, não chama `/api/` da loja (robots e token de integração da Folheteria) e não abre `/Catalogos/` do Tiendeo.

```bash
# Encarte DARE ESPECIAL (Clube Varandas DARE) — rápido, usar na rotina das 07h
python3 scripts/coleta/varandas.py --saida varandas.json

# Também percorre o sitemap e o HTML público de cada produto da loja online
# (preços de oferta da internet, não do clube; leva ~25 min)
python3 scripts/coleta/varandas.py --saida varandas.json --com-loja-online
```

Amostra desta rodada: `/workspace/varandas-amostra.json`.
