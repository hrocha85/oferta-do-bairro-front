import { Box, ButtonBase, Typography, type BoxProps, type SxProps, type Theme } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { art, icons, type ArtName, type IconName } from '../art/art';
import { c } from '../theme';
import type { Oferta } from '../data/types';

/** Ilustração SVG da Jéssica (gerada de telas/src/svg.py) */
export function Art({ name, w, h, sx }: { name: ArtName; w: number; h?: number; sx?: SxProps<Theme> }) {
  return <Box component="span" aria-hidden sx={{ display: 'inline-flex', width: w, height: h ?? w, flex: 'none', '& svg': { display: 'block' }, ...sx }} dangerouslySetInnerHTML={{ __html: art[name] }} />;
}

/** Ícone de interface (sempre acompanhado de texto). Usa a cor do texto (currentColor). */
export function Icon({ name, size = 26, color }: { name: IconName; size?: number; color?: string }) {
  return <Box component="span" aria-hidden sx={{ display: 'inline-flex', width: size, height: size, flex: 'none', color }} dangerouslySetInnerHTML={{ __html: icons[name] }} />;
}

/** Selo obrigatório: "Imagem ilustrativa" (IA) ou "Foto da comunidade" (usuário) */
export function Selo({ tipo, grande }: { tipo: Oferta['foto']; grande?: boolean }) {
  const ia = tipo === 'ia';
  return (
    <Box component="span" sx={{
      position: 'absolute', whiteSpace: 'nowrap', color: '#fff', fontWeight: 700, borderRadius: '8px',
      bgcolor: ia ? 'rgba(31,41,51,.92)' : c.azul, letterSpacing: '.2px', textAlign: 'center',
      ...(grande ? { left: 8, bottom: 8, fontSize: 15, px: '10px', py: '4px' } : { left: 4, right: 4, bottom: 4, fontSize: 12.5, py: '2px' }),
    }}>{ia ? 'Imagem ilustrativa' : 'Foto da comunidade'}</Box>
  );
}

/** Foto da oferta com selo */
export function FotoOferta({ o, w, h, artW, bg = c.laranjaClaro, grande }: { o: Oferta; w: number | string; h: number; artW?: number; bg?: string; grande?: boolean }) {
  const comunidadeArte = o.foto === 'comunidade' && o.arte && !o.fotoUrl;
  return (
    <Box sx={{ position: 'relative', width: w, height: h, borderRadius: grande ? '20px' : '12px', bgcolor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', overflow: 'hidden' }}>
      {o.fotoUrl ? <Box component="img" src={o.fotoUrl} alt={`Foto enviada: ${o.nome}`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : comunidadeArte ? <Art name={o.arte!} w={typeof w === 'number' ? w : 160} h={h} sx={{ width: '100%', '& svg': { width: '100%', height: '100%' } }} />
        : o.arte ? (grande && o.arte === 'coffeeSmall' ? <Art name="coffee" w={190} h={162} /> : <Art name={o.arte} w={artW ?? h * 0.7} />) : null}
      <Selo tipo={o.foto} grande={grande} />
    </Box>
  );
}

/** Faixa superior: o app é protótipo com dados fictícios (pílula das telas) */
export function FaixaPrototipo() {
  return (
    <Box sx={{ height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
      <Box component="span" sx={{ bgcolor: c.grafite, color: '#fff', borderRadius: 99, px: '10px', py: '2px', fontSize: 13, fontWeight: 700, letterSpacing: '.2px' }}>Protótipo · dados fictícios</Box>
    </Box>
  );
}

export function Pill({ children, sx, onClick, ...rest }: BoxProps & { onClick?: () => void }) {
  const base = { display: 'inline-flex', alignItems: 'center', gap: '6px', borderRadius: 99, px: '14px', py: '6px', fontWeight: 700, fontSize: 17, minHeight: 48, fontFamily: 'inherit' } as const;
  if (onClick) return <ButtonBase onClick={onClick} sx={{ ...base, ...(sx as object) }} {...(rest as object)}>{children}</ButtonBase>;
  return <Box component="span" sx={{ ...base, ...(sx as object) }} {...rest}>{children}</Box>;
}

export function Voltar({ fundo = c.azulClaro }: { fundo?: string }) {
  const nav = useNavigate();
  return (
    <Pill onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} sx={{ bgcolor: fundo, color: c.azulNoite, fontSize: 18 }} aria-label="Voltar">
      <Icon name="back" size={22} /> Voltar
    </Pill>
  );
}

export function Preco({ v, size, color, sx }: { v: string; size: number; color?: string; sx?: SxProps<Theme> }) {
  return <Typography variant="price" component="span" sx={{ fontSize: size, color, ...sx }}>{v}</Typography>;
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <Box sx={{ width: size + 8, height: size + 8, borderRadius: '12px', bgcolor: c.laranja, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><path d="M6 14 l10 -8 l10 8 v13 h-20z" fill="#fff" /><text x="16" y="25" textAnchor="middle" fontFamily="Baloo 2" fontWeight="800" fontSize="11" fill={c.azulNoite}>R$</text></svg>
      </Box>
      <Typography component="span" sx={{ fontFamily: "'Baloo 2'", fontWeight: 800, lineHeight: 1.1, color: c.azulNoite, fontSize: size - 2, whiteSpace: 'nowrap' }}>
        Oferta <Box component="span" sx={{ color: c.laranja }}>do</Box> Bairro
      </Typography>
    </Box>
  );
}
