import { Box, Link as MuiLink, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { CLAUSULA_MENSALIDADE_LOJA, VERSAO_TERMOS } from '../config/termosTextos';
import { Tela } from '../components/Layout';
import { Voltar } from '../components/ui';
import { c } from '../theme';

export default function Termos() {
  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 720, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
        <Voltar />
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
          Termos de uso
        </Typography>
        <Typography sx={{ fontSize: 14, color: c.cinza, mt: '4px' }}>Versão {VERSAO_TERMOS} · HR Rocha Consultoria</Typography>

        <Typography sx={{ mt: 2, fontSize: 17, lineHeight: 1.45 }}>
          O Oferta do Bairro é um serviço <b>apenas informativo</b>: não vende produtos nem intermedia pagamentos.
          Preços e ofertas vêm das lojas e da comunidade; confira sempre na loja.
        </Typography>

        <Typography component="h2" sx={{ fontWeight: 800, fontSize: 20, mt: 2.5, color: c.navy }}>
          Contribuições e mensalidade da loja
        </Typography>
        <Box component="ul" sx={{ pl: 2.5, fontSize: 17, lineHeight: 1.45, '& li': { mb: 1 } }}>
          <li>Contribuições de vizinhos e clientes (relação “cliente/vizinho”) são <b>gratuitas</b>.</li>
          <li>
            {CLAUSULA_MENSALIDADE_LOJA}
          </li>
          <li>Não há integração de cobrança nesta versão do aplicativo; qualquer valor será comunicado com antecedência.</li>
        </Box>

        <Typography component="h2" sx={{ fontWeight: 800, fontSize: 20, mt: 2.5, color: c.navy }}>
          Conteúdo e responsabilidade
        </Typography>
        <Typography sx={{ fontSize: 17, lineHeight: 1.45, mt: 1 }}>
          Imagens de produtos são meramente ilustrativas quando indicado. Você responde pelo que publica.
          Ofertas da comunidade passam por revisão. Identificamos autores internamente para moderação, inclusive em postagens anônimas.
        </Typography>

        <Typography sx={{ mt: 3, fontSize: 15, color: c.cinza }}>
          Veja também a{' '}
          <MuiLink component={Link} to="/privacidade" sx={{ fontWeight: 800 }}>
            Política de privacidade
          </MuiLink>
          .
        </Typography>
      </Box>
    </Tela>
  );
}