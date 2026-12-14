/**
 * Índice de busca pré-calculado: sem acento e sem diferença de maiúsculas, tolerante a erros de digitação,
 * com sugestões ("Leite · 102 ofertas") e correção ("Você quis dizer: Leite?").
 * Tudo roda no aparelho; o índice é montado uma vez por catálogo e guardado em cache.
 */
import { norm } from './util';
import type { Mercado, Oferta } from './types';

/** Mesma tokenização de `buscaOfertas` (util.ts), para as contagens baterem com o resultado da lista. */
export const tokensBusca = (s: string) => norm(s).replace(/[(),.]/g, ' ').split(/\s+/).filter(Boolean);

export interface PalavraIndice {
  /** Forma normalizada (sem acento, minúscula). */
  norm: string;
  /** Grafia correta para mostrar ("Maçã", "Café"). */
  exibir: string;
  /** Em quantas ofertas aparece. */
  df: number;
  tipo: 'produto' | 'mercado';
}

export interface ProdutoIndice {
  exibir: string;
  tokens: string[];
}

export interface IndiceBusca {
  ofertas: Oferta[];
  /** Tokens (nome do produto + nome do mercado) de cada oferta, na mesma ordem de `ofertas`. */
  tokensOferta: string[][];
  /** Palavras distintas para sugerir, ordenadas por `norm`. */
  palavras: PalavraIndice[];
  /** Todos os tokens distintos das ofertas (para a busca tolerante). */
  todosTokens: string[];
  /** Nomes de produto distintos (sem repetir o mesmo produto de lojas diferentes). */
  produtos: ProdutoIndice[];
}

export interface Sugestao {
  tipo: 'palavra' | 'produto';
  /** Texto que preenche a busca. */
  texto: string;
  /** Quantas ofertas a busca por esse texto vai mostrar. */
  ofertas: number;
  rotulo?: 'Mercado';
}

const PARAR = new Set(['com', 'sem', 'para', 'por', 'dos', 'das', 'uma', 'uns', 'tipo', 'tipos', 'cada', 'ate']);
const capitalizar = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1) : s);
const acentos = (s: string) => s.normalize('NFD').replace(/[^\u0300-\u036f]/g, '').length;

/** Distância de edição (Damerau, com troca de letras vizinhas) limitada a `max`; devolve `max + 1` se passar. */
export function distanciaEdicao(a: string, b: string, max: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (a === b) return 0;
  let ant2: number[] = [];
  let ant: number[] = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const atual: number[] = [i];
    let minLinha = i;
    for (let j = 1; j <= lb; j++) {
      const custo = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(ant[j] + 1, atual[j - 1] + 1, ant[j - 1] + custo);
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
        v = Math.min(v, ant2[j - 2] + 1);
      }
      atual[j] = v;
      if (v < minLinha) minLinha = v;
    }
    if (minLinha > max) return max + 1;
    ant2 = ant;
    ant = atual;
  }
  return ant[lb] <= max ? ant[lb] : max + 1;
}

/** Erros tolerados: nenhum até 3 letras, 1 de 4 a 7 letras, 2 de 8 letras em diante. */
export const toleranciaErros = (n: number) => (n < 4 ? 0 : n < 8 ? 1 : 2);

/** Nota de parecença entre o que foi digitado (`p`) e uma palavra (`w`): 0 = começa igual; menor é melhor; `null` = longe demais. */
export function notaParecenca(p: string, w: string, folga = 0): number | null {
  if (w.startsWith(p)) return 0;
  if (!/^[a-z]+$/.test(p)) return null;
  const k = toleranciaErros(p.length) + (p.length >= 5 ? folga : 0);
  if (k === 0) return null;
  let melhor = Infinity;
  // palavra inteira (digitou tudo, com erro) ou só o começo dela (ainda digitando, +0,5 de nota)
  const inteira = distanciaEdicao(p, w, k);
  if (inteira <= k) melhor = inteira;
  for (const n of [p.length, p.length + 1]) {
    if (w.length <= n) continue;
    const d = distanciaEdicao(p, w.slice(0, n), k);
    if (d <= k && d + 0.5 < melhor) melhor = d + 0.5;
  }
  return melhor <= k + 0.5 ? melhor : null;
}

export function construirIndiceBusca(ofertas: Oferta[], mercados: Mercado[]): IndiceBusca {
  const nomeMercado = new Map(mercados.map((m) => [m.id, m.nome]));
  const tokensOferta: string[][] = new Array(ofertas.length);
  const todos = new Set<string>();
  const palavrasMap = new Map<string, { variantes: Map<string, number>; ofertas: number; tipo: 'produto' | 'mercado' }>();
  const produtosMap = new Map<string, ProdutoIndice>();

  const somarPalavra = (original: string, tipo: 'produto' | 'mercado', visto: Set<string>) => {
    for (const bruto of original.split(/[^\p{L}]+/u)) {
      if (bruto.length < 3) continue;
      const n = norm(bruto);
      if (!/^[a-z]{3,}$/.test(n) || PARAR.has(n)) continue;
      let p = palavrasMap.get(n);
      if (!p) { p = { variantes: new Map(), ofertas: 0, tipo }; palavrasMap.set(n, p); }
      if (tipo === 'produto') p.tipo = 'produto';
      const forma = bruto.toLocaleLowerCase('pt-BR');
      p.variantes.set(forma, (p.variantes.get(forma) ?? 0) + 1);
      if (!visto.has(n)) { visto.add(n); p.ofertas++; }
    }
  };

  ofertas.forEach((o, i) => {
    const nomeLoja = nomeMercado.get(o.mercadoId) ?? '';
    const toks = tokensBusca(o.nome + ' ' + nomeLoja);
    tokensOferta[i] = toks;
    for (const t of toks) todos.add(t);
    const visto = new Set<string>();
    somarPalavra(o.nome, 'produto', visto);
    somarPalavra(nomeLoja, 'mercado', visto);
    const chave = norm(o.nome).replace(/\s+/g, ' ').trim();
    if (chave && !produtosMap.has(chave)) {
      produtosMap.set(chave, { exibir: o.nome.trim().replace(/\s+/g, ' '), tokens: tokensBusca(o.nome) });
    }
  });

  const palavras: PalavraIndice[] = [];
  for (const [n, p] of palavrasMap) {
    // grafia correta = a variante com mais acentos (a do catálogo sem acento é só descuido); empate: a mais usada
    const forma = [...p.variantes.entries()].sort((a, b) => acentos(b[0]) - acentos(a[0]) || b[1] - a[1])[0][0];
    palavras.push({ norm: n, exibir: capitalizar(forma), df: p.ofertas, tipo: p.tipo });
  }
  palavras.sort((a, b) => (a.norm < b.norm ? -1 : a.norm > b.norm ? 1 : 0));

  return { ofertas, tokensOferta, palavras, todosTokens: [...todos], produtos: [...produtosMap.values()] };
}

const cache = new WeakMap<Oferta[], { mercados: Mercado[]; indice: IndiceBusca }>();

/** Devolve o índice do catálogo (monta na primeira vez, depois reaproveita enquanto a lista de ofertas for a mesma). */
export function obterIndiceBusca(ofertas: Oferta[], mercados: Mercado[]): IndiceBusca {
  const guardado = cache.get(ofertas);
  if (guardado && guardado.mercados === mercados) return guardado.indice;
  const indice = construirIndiceBusca(ofertas, mercados);
  cache.set(ofertas, { mercados, indice });
  return indice;
}

export type FiltroOferta = (o: Oferta) => boolean;

/** Quantas ofertas casam com todos os termos (começo de palavra), como a busca normal faz. */
export function contarOfertas(indice: IndiceBusca, termos: string[], filtro?: FiltroOferta): number {
  if (!termos.length) return 0;
  let n = 0;
  for (let i = 0; i < indice.ofertas.length; i++) {
    const toks = indice.tokensOferta[i];
    if (!termos.every((p) => toks.some((a) => a.startsWith(p)))) continue;
    if (filtro && !filtro(indice.ofertas[i])) continue;
    n++;
  }
  return n;
}

/**
 * Busca tolerante a erros de digitação, usada quando a busca exata não achou nada.
 * Devolve as ofertas e o texto corrigido (ex.: "Leite" para "Leide"), ou `null` se nada parecido existir.
 */
export function buscaTolerante(indice: IndiceBusca, ofertas: Oferta[], q: string): { ofertas: Oferta[]; corrigida: string } | null {
  const ps = tokensBusca(q);
  if (!ps.length) return null;
  const aceitas: Set<string>[] = [];
  for (const p of ps) {
    const ok = new Set<string>();
    for (const t of indice.todosTokens) if (notaParecenca(p, t) !== null) ok.add(t);
    if (!ok.size) return null;
    aceitas.push(ok);
  }
  const ids = new Set(ofertas.map((o) => o.id));
  const achadas: Oferta[] = [];
  for (let i = 0; i < indice.ofertas.length; i++) {
    const o = indice.ofertas[i];
    if (!ids.has(o.id)) continue;
    const toks = indice.tokensOferta[i];
    if (aceitas.every((ok) => toks.some((t) => ok.has(t)))) achadas.push(o);
  }
  if (!achadas.length) return null;
  const corrigida = corrigirConsulta(indice, q);
  return { ofertas: achadas, corrigida: corrigida ?? q.trim() };
}

function candidatas(indice: IndiceBusca, p: string, folga: number, tipo?: 'produto'): { palavra: PalavraIndice; nota: number }[] {
  const r: { palavra: PalavraIndice; nota: number }[] = [];
  for (const w of indice.palavras) {
    if (tipo && w.tipo !== tipo) continue;
    const nota = notaParecenca(p, w.norm, folga);
    if (nota !== null) r.push({ palavra: w, nota });
  }
  return r.sort((a, b) => a.nota - b.nota || b.palavra.df - a.palavra.df || (a.palavra.norm < b.palavra.norm ? -1 : 1));
}

/** "Você quis dizer": troca cada palavra sem correspondência pela palavra mais parecida do catálogo. */
export function corrigirConsulta(indice: IndiceBusca, q: string, folga = 0): string | null {
  const ps = tokensBusca(q);
  if (!ps.length) return null;
  let mudou = false;
  const saida: string[] = [];
  for (const p of ps) {
    const todas = candidatas(indice, p, folga);
    if (!todas.length) {
      // pode ser parte de um token que não vira palavra (número, 500g...): mantém
      if (indice.todosTokens.some((t) => t.startsWith(p))) { saida.push(p); continue; }
      return null;
    }
    const melhor = todas[0];
    if (melhor.nota === 0) {
      const exata = todas.find((x) => x.palavra.norm === p);
      saida.push(exata ? exata.palavra.exibir : p);
    } else {
      saida.push(melhor.palavra.exibir);
      mudou = true;
    }
  }
  if (!mudou) {
    // só acento/maiúscula? ainda vale sugerir a grafia correta se for diferente do digitado
    const texto = saida.join(' ');
    return texto !== q.trim() && norm(texto) === norm(q).replace(/\s+/g, ' ').trim() ? texto : null;
  }
  return saida.join(' ');
}

/**
 * Sugestões para o que a pessoa está digitando: palavras do catálogo que completam (ou corrigem) a última
 * palavra e nomes de produto que existem no catálogo. No máximo `max`.
 */
export function sugerirBusca(indice: IndiceBusca, q: string, max = 8, filtro?: FiltroOferta): Sugestao[] {
  const ps = tokensBusca(q);
  if (!ps.length) return [];
  const ultimo = ps[ps.length - 1];
  const anteriores = ps.slice(0, -1);
  // o que já foi digitado antes da última palavra continua como está
  const textoAnterior = q.trim().split(/\s+/).slice(0, -1).join(' ');
  const saida: Sugestao[] = [];
  const usados = new Set<string>();
  const nTermos = Math.min(4, max);

  const cands = candidatas(indice, ultimo, 0).slice(0, 40);
  // completar com as mais usadas; correções (nota > 0) só entram se houver pouco a completar
  const exatas = cands
    .filter((x) => x.nota === 0)
    .sort(
      (a, b) =>
        Number(b.palavra.norm === ultimo) - Number(a.palavra.norm === ultimo) ||
        b.palavra.df - a.palavra.df ||
        (a.palavra.norm < b.palavra.norm ? -1 : 1),
    );
  // se alguma palavra já começa igual ao digitado, só completa; correção de digitação só quando nada começa igual
  const ordem = exatas.length ? exatas : cands;
  for (const { palavra } of ordem) {
    if (saida.length >= nTermos) break;
    const texto = (textoAnterior ? textoAnterior + ' ' : '') + palavra.exibir;
    if (usados.has(norm(texto))) continue;
    const n = contarOfertas(indice, [...anteriores, palavra.norm], filtro);
    if (n === 0) continue;
    usados.add(norm(texto));
    saida.push({ tipo: 'palavra', texto, ofertas: n, rotulo: palavra.tipo === 'mercado' ? 'Mercado' : undefined });
  }

  // nomes de produto: todas as palavras digitadas começam alguma palavra do nome (ou parecem, quando nada casa)
  const casaProduto = (toks: string[], tolerante: boolean) =>
    ps.every((p) => toks.some((t) => (tolerante ? notaParecenca(p, t) !== null : t.startsWith(p))));
  let prods = indice.produtos.filter((pr) => casaProduto(pr.tokens, false));
  if (!prods.length && exatas.length === 0) prods = indice.produtos.filter((pr) => casaProduto(pr.tokens, true));
  const comNota = prods
    .map((pr) => ({ pr, comeca: pr.tokens[0] !== undefined && notaParecenca(ps[0], pr.tokens[0]) !== null ? 0 : 1 }))
    .sort((a, b) => a.comeca - b.comeca || a.pr.exibir.length - b.pr.exibir.length);
  for (const { pr } of comNota) {
    if (saida.length >= max) break;
    if (usados.has(norm(pr.exibir))) continue;
    usados.add(norm(pr.exibir));
    const n = contarOfertas(indice, pr.tokens, filtro);
    if (n === 0) continue;
    saida.push({ tipo: 'produto', texto: pr.exibir, ofertas: n });
  }
  // não repete o que já está digitado
  return saida.filter((s) => s.texto !== q.trim());
}

/** Palavras de produto mais comuns no catálogo, para sugerir o que buscar quando nada foi encontrado. */
export function palavrasPopulares(indice: IndiceBusca, max = 8): string[] {
  return indice.palavras
    .filter((p) => p.tipo === 'produto' && p.norm.length >= 4)
    .sort((a, b) => b.df - a.df || (a.norm < b.norm ? -1 : 1))
    .slice(0, max)
    .map((p) => p.exibir);
}
