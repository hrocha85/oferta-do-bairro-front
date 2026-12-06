/** Formatadores e rótulos do painel (puros, testáveis). */
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const preco = (v: number | null | undefined) => (v == null ? '—' : brl.format(v));

export function dataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}

export function dataCurta(iso: string | null | undefined): string {
  if (!iso) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—';
}

export const NOME_NIVEL: Record<string, string> = { cadastrado: 'Cadastrado', colaborador: 'Colaborador', moderador: 'Moderador', lojista: 'Lojista', admin: 'Administrador' };
export const NOME_STATUS: Record<string, string> = { pendente: 'Pendente', aprovada: 'Aprovada', rejeitada: 'Rejeitada' };
export const NOME_TIPO_SOLICITACAO: Record<string, string> = { 'sou-lojista': 'Sou lojista', contato: 'Contato / feedback', verificacao: 'Verificação de loja', local: 'Local de loja' };
export const NOME_MOTIVO_REPORTE: Record<string, string> = { acabou: 'Acabou', divergente: 'Preço diferente', outro: 'Outro' };

export const rotuloTipoSolicitacao = (t: string) => NOME_TIPO_SOLICITACAO[t] ?? t;

export function tamanhoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "08:00-20:00" etc. é texto livre; só garante que não passe de 500 caracteres e apara. */
export const horarioValido = (s: string) => s.trim().length <= 500;

/** Converte "12,90" / "12.90" / "R$ 12,90" em número com 2 casas; `null` se inválido. */
export function parsePreco(s: string): number | null {
  const t = s.replace(/[^\d,.-]/g, '').trim();
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null;
  return Math.round(n * 100) / 100;
}

export const dataIsoValida = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Resumo curto dos `dados` de uma solicitação (o back guarda JSON livre). */
export function resumirDados(dados: Record<string, unknown>, max = 6): [string, string][] {
  const fora = new Set(['logoUrl', 'fachadaUrl', 'dataUrl']);
  return Object.entries(dados)
    .filter(([k, v]) => !fora.has(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object')
    .slice(0, max)
    .map(([k, v]) => [k, String(v).slice(0, 200)]);
}
