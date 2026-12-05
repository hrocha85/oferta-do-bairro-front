import { Box, ButtonBase, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { temSeloVerificado } from '../config/featureFlags';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { useApp } from '../data/store';
import type { Oferta } from '../data/types';
import { c, sh } from '../theme';
import { Art, Icon } from './ui';

export const NOME_ANONIMO = 'Colaborador anônimo';

/** Selo "Verificado" para perfis e ofertas públicas de usuários nível colaborador. */
export function SeloVerificado({ compacto = false }: { compacto?: boolean }) {
  const flags = useFeatureFlags();
  if (!flags.seloVerificado) return null;

  return (
    <Box
      component="span"
      aria-label="Colaborador verificado"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: compacto ? '3px' : '4px',
        px: compacto ? '6px' : '8px',
        py: compacto ? '1.5px' : '2.5px',
        borderRadius: '99px',
        bgcolor: c.azulClaro,
        color: c.azul,
        border: `1px solid ${c.line}`,
        boxShadow: sh.pill,
        fontSize: compacto ? 11 : 12,
        fontWeight: 800,
        lineHeight: 1.1,
        whiteSpace: 'nowrap',
        flex: 'none',
      }}
    >
      <Icon name="shield" size={compacto ? 12 : 14} color={c.azul} />
      <span>Verificado</span>
    </Box>
  );
}

/**
 * Linha de autoria exibida em cartões e detalhes de ofertas da comunidade.
 * - Oferta anônima: exibe "Colaborador anônimo", sem link e sem selo.
 * - Oferta pública: exibe avatar, nome, selo "Verificado" (se colaborador) e abre o perfil público ao tocar.
 */
export function AutorOferta({
  o,
  compacto = false,
}: {
  o: Oferta;
  compacto?: boolean;
}) {
  const { colaborador } = useApp();
  const { user } = useAuth();
  const flags = useFeatureFlags();
  const nav = useNavigate();

  if (o.anonima) {
    return (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          color: c.muted,
          fontSize: compacto ? 12.5 : 13.5,
          fontWeight: 700,
          minHeight: compacto ? 28 : 36,
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            width: compacto ? 22 : 28,
            height: compacto ? 22 : 28,
            borderRadius: '50%',
            bgcolor: c.paper2,
            border: `1px solid ${c.borda}`,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 'none',
          }}
        >
          <Icon name="blur" size={compacto ? 13 : 16} color={c.muted} />
        </Box>
        <Typography component="span" sx={{ fontSize: 'inherit', fontWeight: 700, color: c.muted }}>
          {NOME_ANONIMO}
        </Typography>
      </Box>
    );
  }

  if (!o.autorId) return null;

  const col = colaborador(o.autorId);
  const ehUsuarioAtual = o.autorId === 'usuario-atual';
  if (!col && !ehUsuarioAtual) return null;

  const nome = col ? col.nome : (user?.nome ?? 'Você');
  const foto = col ? col.foto : user?.foto;
  const avatarArte = col?.avatarArte ?? 'avatarLucia';
  const verificado = col
    ? temSeloVerificado(flags, col)
    : temSeloVerificado(flags, { nivel: user?.nivel });

  const avatarSize = compacto ? 22 : 30;

  return (
    <ButtonBase
      onClick={(ev) => {
        ev.stopPropagation();
        nav(`/colaborador/${o.autorId}`);
      }}
      aria-label={`Ver perfil público de ${nome}`}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        px: compacto ? '6px' : '8px',
        py: compacto ? '3px' : '5px',
        ml: compacto ? '-6px' : '-8px',
        borderRadius: '10px',
        minHeight: compacto ? 32 : 44,
        maxWidth: '100%',
        textAlign: 'left',
        fontFamily: 'inherit',
        color: c.navy,
        '&:hover': { bgcolor: c.azulClaro },
      }}
    >
      <Box
        component="span"
        aria-hidden
        sx={{
          width: avatarSize,
          height: avatarSize,
          borderRadius: '50%',
          overflow: 'hidden',
          bgcolor: c.azulClaro,
          border: `1.5px solid ${c.borda}`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 'none',
        }}
      >
        {foto ? (
          <Box
            component="img"
            src={foto}
            alt=""
            referrerPolicy="no-referrer"
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Art name={avatarArte} w={avatarSize} semSelo />
        )}
      </Box>
      <Typography
        component="span"
        sx={{
          fontSize: compacto ? 12.5 : 14,
          fontWeight: 800,
          color: c.navy,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {nome}
      </Typography>
      {verificado && <SeloVerificado compacto={compacto} />}
    </ButtonBase>
  );
}
