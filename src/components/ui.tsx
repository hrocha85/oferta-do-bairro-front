import { Box, ButtonBase, Skeleton, Typography, type BoxProps, type SxProps, type Theme } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { art, artPhotos, icons, type ArtName, type IconName } from '../art/art';
import { c, fonts, sh } from '../theme';
import { arteLojaPorId } from '../data/arteLoja';
import {
  type ContextoImagemOferta,
  type ImagemProdutoExterna,
} from '../data/imagemOferta';
import { useImagemOferta } from '../data/useImagemOferta';
import { logoPublicoMercado } from '../data/lojaVerificacao';
import { logoDaLoja } from '../data/logosRedes';
import type { Mercado, Oferta } from '../data/types';
import { SeloLojaVerificada } from './SeloLojaVerificada';

export type SeloTamanho = 'mini' | 'compacto' | 'normal' | 'grande';

/** Foto realista (quando mapeada em artPhotos) ou ilustração SVG como fallback. */
export function Art({
  name,
  w,
  h,
  sx,
  semSelo,
  forcarSvg,
}: {
  name: ArtName;
  w: number;
  h?: number;
  sx?: SxProps<Theme>;
  semSelo?: boolean;
  /** Ignora fotos WebP de exemplo (lojas reais). */
  forcarSvg?: boolean;
}) {
  const foto = forcarSvg ? undefined : artPhotos[name];
  if (foto) {
    const seloTam: SeloTamanho = w >= 110 ? 'normal' : w >= 70 ? 'compacto' : 'mini';
    const radius = w <= 56 ? '10px' : w <= 100 ? '12px' : '16px';
    return (
      <Box component="span" aria-hidden sx={{
        position: 'relative', display: 'inline-flex', width: w, height: h ?? w, flex: 'none',
        borderRadius: radius, overflow: 'hidden', bgcolor: c.paper2, ...sx,
      }}>
        <Box component="img" src={foto} alt="" loading="lazy" decoding="async" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        {!semSelo && <Selo tipo="ia" tamanho={seloTam} />}
      </Box>
    );
  }
  return <Box component="span" aria-hidden sx={{ display: 'inline-flex', width: w, height: h ?? w, flex: 'none', '& svg': { display: 'block' }, ...sx }} dangerouslySetInnerHTML={{ __html: art[name] }} />;
}

/** Ícone de interface (sempre acompanhado de texto). Usa a cor do texto (currentColor). */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  return <Box component="span" aria-hidden sx={{ display: 'inline-flex', width: size, height: size, flex: 'none', color }} dangerouslySetInnerHTML={{ __html: icons[name] }} />;
}

/** Ilustração da loja ou logo oficial da rede / logo verificado (material enviado pelo responsável). */
export function LojaArt({
  m,
  w,
  h,
  sx,
  mostrarSelo,
}: {
  m: Mercado;
  w: number;
  h?: number;
  sx?: SxProps<Theme>;
  mostrarSelo?: boolean;
}) {
  const altura = h ?? w;
  const logoVerificado = logoPublicoMercado(m);
  const logoRede = logoVerificado ? null : logoDaLoja(m);
  const logoSrc = logoVerificado ?? logoRede?.logo;
  if (logoSrc) {
    return (
      <Box
        component="span"
        sx={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 'none',
          width: w,
          height: altura,
          borderRadius: '12px',
          bgcolor: c.branco,
          border: `1.5px solid ${c.borda}`,
          p: '6px',
          boxSizing: 'border-box',
          ...sx,
        }}
      >
        <Box
          component="img"
          src={logoSrc}
          alt={`Logo de ${m.nomeCurto}`}
          loading="lazy" decoding="async"
          sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
        />
        {mostrarSelo && m.verificada && (
          <Box sx={{ position: 'absolute', left: -4, bottom: -6 }}>
            <SeloLojaVerificada compacto />
          </Box>
        )}
      </Box>
    );
  }
  const name = m.arte ?? m.arteSemPlaca ?? arteLojaPorId(m.id);
  return <Art name={name} w={w} h={altura} sx={sx} forcarSvg={!m.ficticio} />;
}

/** Logo pequeno da loja em fundo branco arredondado (object-fit contain), com fallback para IconeLoja. */
export function LogoLoja({
  m,
  size = 24,
  usarIcone = true,
  fallback = 'icone',
  sx,
}: {
  m?: Mercado;
  size?: number;
  /** Usa a versão quadrada compacta (`icone`) quando disponível; `false` usa o logo completo. */
  usarIcone?: boolean;
  /** Quando não houver logo: `'icone'` mostra `IconeLoja`, `'nenhum'` não renderiza nada. */
  fallback?: 'icone' | 'nenhum';
  sx?: SxProps<Theme>;
}) {
  const logoVerificado = m ? logoPublicoMercado(m) : undefined;
  const logoRede = m && !logoVerificado ? logoDaLoja(m) : null;
  const src = logoVerificado ?? (usarIcone ? logoRede?.icone : logoRede?.logo);

  if (src) {
    const radius = Math.max(6, Math.round(size * 0.28));
    const pad = size >= 32 ? '4px' : '2px';
    return (
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 'none',
          width: size,
          height: size,
          borderRadius: `${radius}px`,
          bgcolor: c.branco,
          border: `1px solid ${c.borda}`,
          p: pad,
          boxSizing: 'border-box',
          overflow: 'hidden',
          ...sx,
        }}
      >
        <Box
          component="img"
          src={src}
          alt=""
          loading="lazy" decoding="async"
          sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
        />
      </Box>
    );
  }

  if (fallback === 'nenhum') return null;
  return <IconeLoja size={size} />;
}

export function IconeLoja({ size = 22 }: { size?: number }) {
  return (
    <Box component="span" aria-hidden sx={{ display: 'inline-flex', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M3 9l1.8-5h14.4L21 9z" fill="#fff" stroke="var(--navy)" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M7 4 6 9M11 4 10.7 9M15 4l.3 5M19 4l-1 5" stroke="var(--orange)" strokeWidth="2.2" />
        <path d="M3 9c0 1.8 2 1.8 3 0 1 1.8 3 1.8 4 0 1 1.8 3 1.8 4 0 1 1.8 3 1.8 4 0z" fill="var(--orange)" stroke="var(--navy)" strokeWidth="1.2" />
        <path d="M5 11.5V20h14v-8.5" fill="#fff" stroke="var(--navy)" strokeWidth="1.4" />
        <rect x="10" y="14" width="4" height="6" fill="var(--navy)" />
      </svg>
    </Box>
  );
}

/** Selo obrigatório: "Imagem ilustrativa" (IA) ou "Foto da comunidade" (usuário) */
export function Selo({ tipo, grande, tamanho }: { tipo: Oferta['foto']; grande?: boolean; tamanho?: SeloTamanho }) {
  const ia = tipo === 'ia';
  const tam: SeloTamanho = tamanho ?? (grande ? 'grande' : 'normal');
  const estilo =
    tam === 'grande'
      ? { left: 6, right: 6, bottom: 6, fontSize: 10.5, px: '6px', py: '2.5px', whiteSpace: 'nowrap', borderRadius: '8px' }
      : tam === 'normal'
        ? { left: 4, right: 4, bottom: 4, fontSize: 8.8, px: '4px', py: '2px', whiteSpace: 'nowrap', borderRadius: '8px' }
        : tam === 'compacto'
          ? { left: 3, right: 3, bottom: 3, fontSize: 8.4, lineHeight: 1.1, px: '3px', py: '1.5px', whiteSpace: 'nowrap', borderRadius: '6px' }
          : { left: 0, right: 0, bottom: 0, fontSize: 7.5, lineHeight: 1.05, px: '2px', py: '1.5px', whiteSpace: 'normal', borderRadius: 0 };
  return (
    <Box component="span" sx={{
      position: 'absolute',
      color: '#fff',
      fontWeight: 800,
      bgcolor: ia ? 'rgba(22,35,61,.84)' : c.navy2,
      letterSpacing: tam === 'mini' ? '0' : '.1px',
      textAlign: 'center',
      pointerEvents: 'none',
      ...estilo,
    }}>{ia ? 'Imagem ilustrativa' : 'Foto da comunidade'}</Box>
  );
}

function CreditoOff({
  credito,
  grande,
}: {
  credito: { label: string; href: string };
  grande?: boolean;
}) {
  return (
    <Box
      component="a"
      href={credito.href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(ev) => ev.stopPropagation()}
      sx={{
        position: 'absolute',
        left: 3,
        right: 3,
        bottom: 3,
        fontSize: grande ? 9 : 7.2,
        lineHeight: 1.1,
        fontWeight: 800,
        color: '#fff',
        bgcolor: 'rgba(22,35,61,.84)',
        borderRadius: '6px',
        px: '4px',
        py: '2px',
        textAlign: 'center',
        textDecoration: 'none',
        zIndex: 2,
        '&:hover': { textDecoration: 'underline' },
      }}
    >
      {credito.label}
    </Box>
  );
}

/** Foto da oferta com selo, Skeleton enquanto carrega e fallback de IA se a URL falhar. */
export function FotoOferta({
  o,
  w,
  h,
  artW,
  bg,
  grande,
  imagensProduto,
  contextoImagem,
}: {
  o: Oferta;
  w: number | string;
  h: number;
  artW?: number;
  bg?: string;
  grande?: boolean;
  imagensProduto?: Record<string, ImagemProdutoExterna>;
  contextoImagem?: ContextoImagemOferta;
}) {
  const { img, carregando, onLoad, onError, refImagem } = useImagemOferta(o, imagensProduto, contextoImagem);
  const seloTam = grande ? 'grande' : 'compacto';
  const artSize = artW ?? (typeof h === 'number' ? h * 0.72 : 62);
  const fotoComunidade = o.foto === 'comunidade' && img.modo === 'loja' && !!o.fotoUrl && img.src === o.fotoUrl;

  return (
    <Box sx={{
      position: 'relative',
      width: w,
      height: h,
      borderRadius: grande ? '14px' : '12px',
      background: bg ?? 'linear-gradient(180deg, #e9e6dc, #fffdf8 45%)',
      boxShadow: sh.inset,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 'none',
      overflow: 'hidden',
    }}>
      {img.src ? (
        <>
          {carregando && (
            <Skeleton
              variant="rounded"
              animation="wave"
              width="100%"
              height="100%"
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: 'rgba(232,226,210,.9)',
                zIndex: 1,
                borderRadius: 'inherit',
              }}
            />
          )}
          <Box
            component="img"
            ref={refImagem}
            src={img.src}
            alt={img.modo === 'openfoodfacts' ? `Embalagem: ${o.nome}` : fotoComunidade ? `Foto enviada: ${o.nome}` : o.nome}
            loading="lazy" decoding="async"
            onLoad={onLoad}
            onError={onError}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              bgcolor: '#fff',
              opacity: carregando ? 0 : 1,
              transition: 'opacity .25s ease',
            }}
          />
        </>
      ) : (
        <Art
          name={img.arte ?? 'produto'}
          w={grande && img.arte === 'coffeeSmall' ? 110 : artSize}
          h={grande && img.arte === 'coffeeSmall' ? 96 : typeof h === 'number' ? h : undefined}
          semSelo
          forcarSvg
        />
      )}
      {img.creditoOff && !carregando && <CreditoOff credito={img.creditoOff} grande={grande} />}
      {fotoComunidade && !carregando ? (
        <Selo tipo="comunidade" grande={grande} tamanho={seloTam} />
      ) : img.mostrarSeloIlustrativo && !carregando ? (
        <Selo tipo="ia" grande={grande} tamanho={seloTam} />
      ) : null}
    </Box>
  );
}

/** Alias do componente compartilhado de foto da oferta (selo, fallback de IA e Skeleton). */
export const ImagemOferta = FotoOferta;

/** Preço no estilo etiqueta de gôndola (R$ + reais grande + ,centavos sobrescrito) */
export function PrecoTag({ valor, xl = false }: { valor: number; xl?: boolean }) {
  const [reais, centavos] = valor.toFixed(2).split('.');
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'flex-start',
        fontFamily: fonts.title,
        fontWeight: 800,
        color: c.ink,
        lineHeight: 0.9,
        letterSpacing: '-1px',
        textShadow: '0 1px 0 rgba(255,255,255,.55)',
      }}
    >
      <Box component="small" sx={{ fontSize: xl ? 22 : 14.5, mt: xl ? '10px' : '6px', mr: '3px', letterSpacing: 0, fontWeight: 800 }}>
        R$
      </Box>
      <Box component="span" sx={{ fontSize: xl ? 68 : 44, lineHeight: 0.88 }}>
        {reais}
      </Box>
      <Box component="sup" sx={{ fontSize: xl ? 32 : 21, mt: xl ? '8px' : '4px', ml: '1px', letterSpacing: 0, fontWeight: 800 }}>
        ,{centavos}
      </Box>
    </Box>
  );
}

export function Pill({ children, sx, onClick, ...rest }: BoxProps & { onClick?: () => void }) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    borderRadius: 99,
    px: '11px',
    py: '4px',
    fontWeight: 800,
    fontSize: 13,
    minHeight: onClick ? 44 : 26,
    color: c.navy,
    background: onClick ? 'linear-gradient(180deg, #ffffff, #f0ecdf)' : 'linear-gradient(180deg, #eef3fb, #d9e4f5)',
    boxShadow: onClick ? sh.raised : sh.pill,
    textShadow: '0 1px 0 #fff',
    fontFamily: fonts.body,
    transition: 'transform .08s, box-shadow .08s',
    ...(onClick && {
      '&:active': {
        transform: 'translateY(3px)',
        background: 'linear-gradient(180deg, #e9e4d6, #f4f0e4)',
        boxShadow: sh.pressed,
      },
    }),
  } as const;
  if (onClick) return <ButtonBase onClick={onClick} sx={{ ...base, ...(sx as object) }} {...(rest as object)}>{children}</ButtonBase>;
  return <Box component="span" sx={{ ...base, ...(sx as object) }} {...rest}>{children}</Box>;
}

export function Voltar({ fundo: _fundo, redondo = false }: { fundo?: string; redondo?: boolean }) {
  const nav = useNavigate();
  const handleBack = () => (window.history.length > 1 ? nav(-1) : nav('/'));
  if (redondo) {
    return (
      <ButtonBase
        onClick={handleBack}
        aria-label="Voltar"
        sx={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          flex: 'none',
          color: c.navy,
          background: 'linear-gradient(180deg, #ffffff, #f0ecdf)',
          boxShadow: sh.raised,
          transition: 'transform .08s, box-shadow .08s',
          '&:active': {
            transform: 'translateY(3px)',
            background: 'linear-gradient(180deg, #e9e4d6, #f4f0e4)',
            boxShadow: sh.pressed,
          },
        }}
      >
        <Icon name="back" size={22} color={c.navy} />
      </ButtonBase>
    );
  }
  return (
    <Pill onClick={handleBack} sx={{ fontSize: 15, px: '14px' }} aria-label="Voltar">
      <Icon name="back" size={20} color={c.navy} /> Voltar
    </Pill>
  );
}

export function Preco({ v, size, color, sx }: { v: string; size: number; color?: string; sx?: SxProps<Theme> }) {
  return <Typography variant="price" component="span" sx={{ fontSize: size, color, ...sx }}>{v}</Typography>;
}

/** Ícone glossy laranja "R$" da marca */
export function LogoBadge({ size = 36, fontSize }: { size?: number; fontSize?: number }) {
  const radius = Math.round(size * 0.28);
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: `${radius}px`,
        position: 'relative',
        flex: 'none',
        background: `linear-gradient(180deg, #ffa84d 0, ${c.orange} 50%, ${c.orange3} 100%)`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.65), inset 0 -2px 0 rgba(150,60,0,.35), 0 2px 0 rgba(150,60,0,.25), 0 4px 8px rgba(226,112,10,.35)',
        display: 'grid',
        placeItems: 'center',
        fontFamily: fonts.title,
        fontWeight: 800,
        fontSize: fontSize ?? Math.round(size * 0.42),
        letterSpacing: '-.3px',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: '1px 1px 52% 1px',
          borderRadius: `${radius - 1}px ${radius - 1}px 14px 14px`,
          background: 'linear-gradient(180deg, rgba(255,255,255,.5), rgba(255,255,255,.04))',
          pointerEvents: 'none',
        },
      }}
    >
      <Box component="b" sx={{ position: 'relative', zIndex: 1, color: '#fff', textShadow: '0 -1px 0 rgba(130,50,0,.55)' }}>
        R$
      </Box>
    </Box>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  const boxSize = Math.max(34, size + 14);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <LogoBadge size={boxSize} />
      <Typography
        component="span"
        sx={{
          fontFamily: fonts.title,
          fontWeight: 800,
          lineHeight: 1,
          color: c.navy,
          fontSize: Math.max(19, size),
          letterSpacing: '-.2px',
          whiteSpace: 'nowrap',
          textShadow: '0 1px 0 rgba(255,255,255,.9)',
        }}
      >
        Oferta <Box component="em" sx={{ fontStyle: 'normal', color: c.orange }}>do Bairro</Box>
      </Typography>
    </Box>
  );
}
