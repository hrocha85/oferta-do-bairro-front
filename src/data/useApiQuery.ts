import { useEffect, useState } from 'react';
import { apiCatalogoAtiva } from './api';

/**
 * Consulta à API com debounce e cancelamento. Devolve `null` quando a API está desligada,
 * enquanto a resposta da `chave` atual não chegou, ou se a chamada falhou — nesses casos a
 * tela cai no filtro local, então nunca fica em branco nem pisca.
 */
export function useApiQuery<T>(chave: string, buscar: (signal: AbortSignal) => Promise<T>, debounceMs = 200): T | null {
  const [res, setRes] = useState<{ chave: string; valor: T } | null>(null);

  useEffect(() => {
    if (!apiCatalogoAtiva) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      buscar(ctl.signal).then((valor) => setRes({ chave, valor })).catch(() => { /* cancelada ou API fora: usa o filtro local */ });
    }, debounceMs);
    return () => { clearTimeout(t); ctl.abort(); };
    // `buscar` é recriada a cada render; a `chave` identifica a consulta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, debounceMs]);

  return res && res.chave === chave ? res.valor : null;
}
