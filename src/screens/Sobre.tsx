import { Box, Link as MuiLink, Typography } from '@mui/material';
import { BotaoCompartilharApp } from '../components/BotaoCompartilharApp';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Voltar } from '../components/ui';
import { APP_VERSION, BUILD_ISO, GITHUB_SHA_SHORT, rotuloBuild } from '../config/appInfo';
import { carregarMetaDados, formatarAtualizadoEm } from '../data/metaDados';
import { c } from '../theme';

export default function Sobre() {
  const [atualizadoEm, setAtualizadoEm] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    carregarMetaDados(ctrl.signal).then((m) => {
      if (m) setAtualizadoEm(m.atualizadoEm);
    });
    return () => ctrl.abort();
  }, []);

  const buildData = BUILD_ISO ? new Date(BUILD_ISO).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' }) : null;

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
        <Voltar />
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
          Sobre o app
        </Typography>
        <Typography sx={{ fontWeight: 800, fontSize: 20, mt: 2, color: c.navy }}>Oferta do Bairro</Typography>
        <Typography sx={{ fontSize: 17, lineHeight: 1.45, mt: 1 }}>
          Plataforma informativa de ofertas de Santos e São Vicente. Não vendemos produtos — reunimos preços e promoções
          para você comparar e conferir na loja.
        </Typography>
        <Typography sx={{ fontSize: 16, color: c.cinza, mt: 2 }}>
          Versão <b>{APP_VERSION}</b>
          {buildData ? <> · build {buildData}</> : null}
          {GITHUB_SHA_SHORT && GITHUB_SHA_SHORT !== 'local' ? <> · commit {GITHUB_SHA_SHORT}</> : null}
        </Typography>
        <Typography sx={{ fontSize: 15, color: c.cinza, mt: 0.5 }}>{rotuloBuild()}</Typography>

        <Typography sx={{ fontSize: 17, mt: 2, lineHeight: 1.45 }}>
          Desenvolvido por <b>HR Rocha Consultoria</b> · <b>UpBase</b>
        </Typography>
        <Typography sx={{ fontSize: 16, color: c.laranjaTexto, fontWeight: 700, mt: 1 }}>
          Em desenvolvimento: novidades chegam com frequência.
        </Typography>

        {atualizadoEm && (
          <Typography sx={{ fontSize: 15, color: c.cinza, mt: 2 }}>
            Dados de ofertas atualizados em: <b>{formatarAtualizadoEm(atualizadoEm)}</b>
          </Typography>
        )}

        <Box sx={{ mt: 2.5 }}>
          <BotaoCompartilharApp variant="contained" />
        </Box>

        <Box component="ul" sx={{ mt: 2.5, pl: 2.5, fontSize: 17, lineHeight: 1.6, '& a': { fontWeight: 800 } }}>
          <li><MuiLink component={Link} to="/termos">Termos de uso</MuiLink></li>
          <li><MuiLink component={Link} to="/privacidade">Política de privacidade</MuiLink></li>
          <li><MuiLink component={Link} to="/fale-conosco">Fale conosco</MuiLink></li>
          <li><MuiLink component={Link} to="/sou-lojista">Sou lojista</MuiLink></li>
        </Box>
      </Box>
    </Tela>
  );
}