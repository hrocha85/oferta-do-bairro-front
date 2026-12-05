import { Box, Link as MuiLink, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Voltar } from '../components/ui';
import { c } from '../theme';

export default function Privacidade() {
  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 720, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
        <Voltar />
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
          Política de privacidade
        </Typography>
        <Typography sx={{ fontSize: 14, color: c.cinza, mt: '4px' }}>HR Rocha Consultoria · aplicativo Oferta do Bairro</Typography>

        <Typography sx={{ mt: 2, fontSize: 17, lineHeight: 1.45 }}>
          Tratamos dados mínimos para operar o app: conta (nome, e-mail), preferências salvas neste aparelho e,
          telefone no cadastro e dados opcionais que você adicionar em &quot;Editar perfil&quot; (bairro, foto, etc.).
        </Typography>
        <Typography sx={{ mt: 1.5, fontSize: 17, lineHeight: 1.45 }}>
          Usamos cookies e armazenamento local essenciais para login, consentimentos e preferências.
          A localização GPS, quando usada, fica no aparelho para calcular distâncias.
        </Typography>
        <Typography sx={{ mt: 1.5, fontSize: 17, lineHeight: 1.45 }}>
          Você pode pedir correção ou exclusão de dados pelo canal de suporte indicado no app.
          Não vendemos seus dados.
        </Typography>

        <Typography sx={{ mt: 3, fontSize: 15, color: c.cinza }}>
          <MuiLink component={Link} to="/termos" sx={{ fontWeight: 800 }}>
            Termos de uso
          </MuiLink>
        </Typography>
      </Box>
    </Tela>
  );
}