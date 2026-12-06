/** Data/hora no fuso America/Sao_Paulo (sem dependência externa). */

const TZ = 'America/Sao_Paulo';

export function partesHojeSP(): { ano: number; mes: number; dia: number; diaSemana: number; hora: number; minuto: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = get('weekday');
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    ano: Number(get('year')),
    mes: Number(get('month')),
    dia: Number(get('day')),
    diaSemana: map[wd] ?? 0,
    hora: Number(get('hour')),
    minuto: Number(get('minute')),
  };
}

/** Hoje em São Paulo como YYYY-MM-DD. */
export function hojeIsoSP(): string {
  const { ano, mes, dia } = partesHojeSP();
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function isoParaDdMm(iso: string): string {
  const [, m, d] = iso.split('-');
  return d && m ? `${d}/${m}` : iso;
}
/** Converte um instante ISO para YYYY-MM-DD no fuso de São Paulo. */
export function isoInstantParaDiaSP(iso: string): string | undefined {
  const t = iso?.trim();
  if (!t) return undefined;
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) {
    return /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : undefined;
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function formatarHoraSP(iso: string): string | undefined {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (tipo: string) => parts.find((p) => p.type === tipo)?.value ?? '';
  const hora = get('hour').padStart(2, '0');
  const minuto = get('minute').padStart(2, '0');
  return `${hora}:${minuto}`;
}
