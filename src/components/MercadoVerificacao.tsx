import { Box, Button, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { usePermissions } from '../config/useFeatureFlag';
import { perfilCadastroCompleto } from '../data/perfilComplementar';
import { apiFormulariosAtiva } from '../data/api';
import {
  enviarSolicitacaoVerificacaoApi,
  novaSolicitacaoLocal,
  reduzirLogoLoja,
} from '../data/lojaVerificacao';
import { useApp } from '../data/store';
import type { Mercado } from '../data/types';
import { c } from '../theme';
import { SeloLojaVerificada } from './SeloLojaVerificada';

export function MercadoVerificacao({ m }: { m: Mercado }) {
  const { e, set, avisar } = useApp();
  const { user, openLoginModal } = useAuth();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const solicitacoes = e.solicitacoesVerificacao ?? [];
  const minha = user
    ? solicitacoes.find((s) => s.mercadoId === m.id && s.solicitanteId === user.email && s.status === 'em_analise')
    : undefined;

  const irCadastro = () => {
    const retorno = encodeURIComponent(`/mercado/${m.id}`);
    nav(`/perfil?completar=1&retorno=${retorno}`);
  };

  const enviar = async () => {
    if (!logoPreview || !user) return;
    setEnviando(true);
    try {
      if (apiFormulariosAtiva) await enviarSolicitacaoVerificacaoApi(m.id, logoPreview);
      const sol = novaSolicitacaoLocal(m.id, user.email, logoPreview);
      set((s) => ({
        ...s,
        solicitacoesVerificacao: [sol, ...(s.solicitacoesVerificacao ?? [])],
      }));
      avisar(apiFormulariosAtiva ? 'Solicitação enviada! Status: Em análise.' : 'Solicitação salva neste aparelho (Em análise).');
      setLogoPreview(null);
    } catch (err) {
      avisar(err instanceof Error ? err.message : 'Não foi possível enviar o logo.');
    } finally {
      setEnviando(false);
    }
  };

  const abrir = () => {
    guard('postarOferta', () => {
      if (!user) {
        openLoginModal({ reason: 'Entre para solicitar verificação da loja.' });
        return;
      }
      if (!perfilCadastroCompleto(user, e.perfilComplementar)) {
        avisar('Complete nome, e-mail e telefone no seu cadastro.');
        irCadastro();
        return;
      }
      inputRef.current?.click();
    }, 'Entre para solicitar verificação da loja.');
  };

  return (
    <Box sx={{ mt: 2, p: '14px', borderRadius: '16px', border: `1.5px solid ${c.borda}`, bgcolor: c.paper }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography sx={{ fontWeight: 800, fontSize: 17, color: c.navy }}>Loja verificada</Typography>
        {m.verificada && <SeloLojaVerificada compacto />}
      </Box>
      {m.verificada ? (
        <Typography sx={{ fontSize: 15, color: c.cinza, mt: 0.5 }}>Esta loja foi verificada pela equipe.</Typography>
      ) : (
        <>
          <Typography sx={{ fontSize: 15, color: c.cinza, mt: 0.5, lineHeight: 1.35 }}>
            <b>Sou dono desta loja?</b> Envie o logo da loja (PNG/JPG/WebP, até 2 MB). Até a aprovação, só você vê o preview.
          </Typography>
          {minha && (
            <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box component="img" src={minha.logoUrlPendente} alt="Logo pendente" sx={{ width: 72, height: 72, objectFit: 'contain', borderRadius: '10px', border: `1px solid ${c.borda}`, bgcolor: '#fff' }} />
              <Typography sx={{ fontSize: 14, fontWeight: 700, color: c.laranjaTexto }}>Em análise</Typography>
            </Box>
          )}
          {logoPreview && (
            <Box sx={{ mt: 1 }}>
              <Box component="img" src={logoPreview} alt="Preview do logo" sx={{ width: 96, height: 96, objectFit: 'contain', borderRadius: '12px', border: `1px solid ${c.borda}`, bgcolor: '#fff' }} />
            </Box>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={async (ev) => {
              const f = ev.target.files?.[0];
              if (!f) return;
              try {
                setLogoPreview(await reduzirLogoLoja(f));
              } catch (er) {
                avisar(er instanceof Error ? er.message : 'Erro ao processar imagem.');
              }
            }}
          />
          <Box sx={{ display: 'flex', gap: 1, mt: 1.25, flexWrap: 'wrap' }}>
            <Button size="compact" variant="outlined" onClick={abrir}>Solicitar verificação</Button>
            {logoPreview && (
              <Button size="compact" disabled={enviando} onClick={enviar}>Enviar pedido</Button>
            )}
          </Box>
        </>
      )}
    </Box>
  );
}