import { partesHojeSP } from './tempoSP';

/** Interpreta horários comuns das redes (Seg–Sáb …; Dom …). */
export function abertoAgoraFromHorario(horario: string | null | undefined): boolean {
  if (!horario?.trim()) return true;

  const { diaSemana, hora, minuto } = partesHojeSP();
  const minutosAgora = hora * 60 + minuto;
  const domingo = diaSemana === 0;

  const segmentos = horario.split(';').map((s) => s.trim()).filter(Boolean);
  for (const seg of segmentos) {
    const dom = /domingo|\bdom\b/i.test(seg);
    const segSab = /seg|sáb|sab/i.test(seg);
    if (domingo && !dom) continue;
    if (!domingo && dom && !segSab) continue;

    const m = seg.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
    if (!m) continue;
    const ini = Number(m[1]) * 60 + Number(m[2]);
    const fim = Number(m[3]) * 60 + Number(m[4]);
    if (minutosAgora >= ini && minutosAgora < fim) return true;
  }

  return false;
}