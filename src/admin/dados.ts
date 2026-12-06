import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useAviso, textoDoErro } from './comum';
import { admEnviar, admGet } from './adminApi';

type Params = Record<string, string | number | boolean | undefined | null>;

/** GET do painel com cache do react-query (a chave começa com `adm`, para invalidar tudo de uma vez). */
export function useAdmGet<T>(chave: string, caminho: string, params: Params = {}, opcoes: { manter?: boolean } = {}) {
  return useQuery({
    queryKey: ['adm', chave, params],
    queryFn: ({ signal }) => admGet<T>(caminho, params, signal),
    staleTime: 15_000,
    retry: (n, e) => n < 1 && !(e instanceof Error && /sess|permiss/i.test(e.message)),
    ...(opcoes.manter ? { placeholderData: keepPreviousData } : {}),
  });
}

/** Ação de escrita: avisa o resultado e recarrega os dados do painel. */
export function useAdmAcao<V>(metodo: 'POST' | 'PATCH', caminho: (v: V) => string, corpo: (v: V) => unknown, sucesso: string | ((v: V) => string)) {
  const qc = useQueryClient();
  const avisar = useAviso();
  return useMutation({
    mutationFn: (v: V) => admEnviar(metodo, caminho(v), corpo(v)),
    onSuccess: (_r, v) => { avisar(typeof sucesso === 'function' ? sucesso(v) : sucesso); void qc.invalidateQueries({ queryKey: ['adm'] }); },
    onError: (e) => avisar(textoDoErro(e), 'error'),
  });
}
