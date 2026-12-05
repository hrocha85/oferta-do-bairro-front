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