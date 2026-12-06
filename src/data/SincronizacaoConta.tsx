import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { apiAtiva } from './api';
import {
  aplicarEstadoRemoto, chamarApi, operacoes, estadoParaSincronizar, EVENTO_SESSAO, jaSincronizou, lerSessao, limparSessao, marcarSincronizado,
  nivelDoServidor, operacoesIniciais, retratar, SessaoExpirada, type EstadoRemoto, type Operacao, type Retrato,
} from './contaApi';
import { useApp } from './store';

const ESPERA_MS = 1500;
const NOVA_TENTATIVA_MS = 60_000;

async function executar(ops: Operacao[]) {
  for (const op of ops) await chamarApi(op.metodo, op.caminho, op.corpo);
}

/**
 * Liga o estado do aparelho à conta na API quando há sessão (login Google validado no servidor):
 * no primeiro login junta o que estava só no aparelho; depois manda só o que mudou.
 * Offline ou sem login tudo fica no localStorage e é reenviado quando a conexão volta.
 */
export function SincronizacaoConta() {
  const { user, logout, updateUser } = useAuth();
  const { e, set, avisar } = useApp();
  const [sessao, setSessao] = useState(lerSessao);
  const enviado = useRef<Retrato | null>(null);
  const ocupado = useRef(false);
  const [tentativa, setTentativa] = useState(0);
  const estado = useRef(e);
  useEffect(() => { estado.current = e; }, [e]);

  useEffect(() => {
    const atualizar = () => setSessao(lerSessao());
    const online = () => setTentativa((t) => t + 1);
    window.addEventListener(EVENTO_SESSAO, atualizar);
    window.addEventListener('storage', atualizar);
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener(EVENTO_SESSAO, atualizar);
      window.removeEventListener('storage', atualizar);
      window.removeEventListener('online', online);
    };
  }, []);

  // saiu da conta no app: a sessão da API vai junto
  useEffect(() => {
    if (!user && sessao) limparSessao();
    if (!sessao) enviado.current = null;
  }, [user, sessao]);

  const tratarErro = (err: unknown) => {
    if (err instanceof SessaoExpirada) {
      enviado.current = null;
      logout();
      avisar('Sua sessão expirou. Entre de novo para continuar salvando na sua conta.');
    }
    // erro de rede/servidor: tenta de novo depois (os dados continuam no aparelho)
  };

  // primeiro contato com a conta nesta sessão
  useEffect(() => {
    if (!apiAtiva || !user || !sessao || enviado.current || ocupado.current) return;
    ocupado.current = true;
    void (async () => {
      try {
        const local = estado.current;
        const primeira = !jaSincronizou(sessao.usuarioId);
        if (primeira) await executar(operacoesIniciais(local));
        const remoto = primeira
          ? await chamarApi<EstadoRemoto>('POST', '/api/me/sincronizar', estadoParaSincronizar(local))
          : await chamarApi<EstadoRemoto>('GET', '/api/me');
        if (primeira) marcarSincronizado(sessao.usuarioId);
        const nivel = nivelDoServidor(remoto.usuario.nivel);
        const emailVerificado = remoto.usuario.emailVerificado;
        if (user.nivel !== nivel || (emailVerificado !== undefined && user.emailVerificado !== emailVerificado)) {
          updateUser({ nivel, ...(emailVerificado !== undefined && user.provedor === 'email' ? { emailVerificado } : {}) });
        }
        // retrato do que o servidor já tem (a partir do estado do início): o que surgiu no aparelho durante a chamada vai na próxima rodada
        enviado.current = retratar(aplicarEstadoRemoto(local, remoto));
        set((atual) => aplicarEstadoRemoto(atual, remoto));
        setTentativa((t) => t + 1);
      } catch (err) {
        tratarErro(err);
      } finally {
        ocupado.current = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, sessao, tentativa]);

  // depois: manda só o que mudou (com espera, para juntar cliques seguidos)
  useEffect(() => {
    if (!apiAtiva || !user || !sessao || !enviado.current) return;
    const id = window.setTimeout(() => {
      const antes = enviado.current;
      if (!antes || ocupado.current) return;
      const atual = estado.current;
      const ops = operacoes(antes, atual);
      if (!ops.length) return;
      ocupado.current = true;
      void executar(ops)
        .then(() => { enviado.current = retratar(atual); })
        .catch(tratarErro)
        .finally(() => { ocupado.current = false; });
    }, ESPERA_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e, user, sessao, tentativa]);

  // nova tentativa periódica enquanto houver algo pendente
  useEffect(() => {
    if (!apiAtiva || !sessao) return;
    const id = window.setInterval(() => setTentativa((t) => t + 1), NOVA_TENTATIVA_MS);
    return () => window.clearInterval(id);
  }, [sessao]);

  return null;
}
