import { Box, Link as MuiLink } from '@mui/material';
import { Link } from 'react-router-dom';
import { c } from '../theme';

const links = [
  { to: '/fale-conosco', label: 'Fale conosco' },
  { to: '/sobre', label: 'Sobre o app' },
  { to: '/termos', label: 'Termos' },
  { to: '/privacidade', label: 'Privacidade' },
] as const;

export function RodapeLinks({ compacto }: { compacto?: boolean }) {
  return (
    <Box
      component="nav"
      aria-label="Links legais e contato"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: compacto ? '8px 14px' : '10px 18px',
        py: compacto ? '8px' : '12px',
        px: 2,
        fontSize: compacto ? 13 : 14,
        fontWeight: 700,
        color: c.cinza,
        borderTop: compacto ? 'none' : `1px solid ${c.borda}`,
      }}
    >
      {links.map((l) => (
        <MuiLink key={l.to} component={Link} to={l.to} sx={{ color: c.azulNoite, textDecoration: 'underline', textUnderlineOffset: '3px' }}>
          {l.label}
        </MuiLink>
      ))}
    </Box>
  );
}