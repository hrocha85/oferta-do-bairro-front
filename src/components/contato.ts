import type { Mercado } from '../data/types';

export type Acao = 'whatsapp' | 'ligar' | 'instagram' | 'site' | 'rota';
const NOMES: Record<Acao, string> = { whatsapp: 'o WhatsApp', ligar: 'a ligação', instagram: 'o Instagram', site: 'o site', rota: 'a rota no mapa' };

export function linkContato(m: Mercado, a: Acao): string | undefined {
  const k = m.contato;
  switch (a) {
    case 'whatsapp': return k.whatsapp && `https://wa.me/${k.whatsapp}`;
    case 'ligar': return k.telefone && `tel:${k.telefone}`;
    case 'instagram': return k.instagram && `https://instagram.com/${k.instagram}`;
    case 'site': return k.site;
    case 'rota': return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(m.endereco)}`;
  }
}

/** Abre o contato do mercado. Com dados fictícios, só avisa (não liga nem abre perfil de verdade). */
export function abrirContato(m: Mercado, a: Acao, avisar: (s: string) => void) {
  const url = linkContato(m, a);
  if (!url) return avisar(`Esse mercado ainda não informou ${NOMES[a].replace(/^(o|a) /, '')}.`);
  if (m.ficticio) return avisar(`Protótipo: no app real, abre ${NOMES[a]} do ${m.nomeCurto}.`);
  window.open(url, '_blank', 'noopener');
}
