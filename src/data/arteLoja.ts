import type { ArtName } from '../art/art';
import type { Categoria } from './types';

const LOJAS_PLAIN: ArtName[] = ['storeOrangePlain', 'storeGreenPlain', 'storeBluePlain', 'storeRedPlain'];

export function arteLojaPorId(id: string): ArtName {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return LOJAS_PLAIN[Math.abs(h) % LOJAS_PLAIN.length];
}

export const artePorCategoria: Record<Categoria, ArtName> = {
  hortifruti: 'hortifruti',
  acougue: 'acougue',
  limpeza: 'limpeza',
  mercearia: 'mercearia',
};