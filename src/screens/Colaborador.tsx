import { Box, Button, Typography } from '@mui/material';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SeloVerificado } from '../components/AutorOferta';
import { CartaoOferta } from '../components/CartaoOferta';
import { Tela } from '../components/Layout';
import { PullToRefreshAtivo } from '../components/PullToRefresh';
import { Art, Icon, Voltar } from '../components/ui';
import { temSeloVerificado } from '../config/featureFlags';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { ordenarOfertasPorTierImagem } from '../data/tierImagemOferta';
import { useApp } from '../data/store';
import type { Colaborador as ColaboradorTipo } from '../data/types';
import { c, fonts, sh } from '../theme';

export default function Colaborador() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const flags = useFeatureFlags();
  const { user, requireAuth } = useAuth();
  const {
    cat,
    colaborador,
    ofertas,
    seguindoColaborador,
    seguidoresColaborador,
    toggleSeguirColaborador,
  } = useApp();

  const ehProprio = id === 'usuario-atual';
  const colCatalogo = colaborador(id);

  const perfil: ColaboradorTipo | null = useMemo(() => {
    if (colCatalogo) return colCatalogo;
    if (ehProprio && user) {
      const aprovadas = ofertas.filter((o) => o.autorId === 'usuario-atual' && !o.anonima && !o.emRevisao).length;
      return {
        id: 'usuario-atual',
        nome: user.nome,
        foto: user.foto,
        avatarArte: 'avatarLucia',
        nivel: user.nivel ?? 'cadastrado',
        ofertasAprovadas: aprovadas,
        rejeicoesRecentes: 0,
        seguidores: 0,
      };
    }
    return null;
  }, [colCatalogo, ehProprio, user, ofertas]);

  const ctxImagem = useMemo(() => contextoImagemDoCatalogo(cat), [cat]);
  const ofertasPublicas = useMemo(() => {
    if (!perfil) return [];
    const lista = ofertas.filter((o) => o.autorId === perfil.id && !o.anonima && !o.emRevisao);
    return ordenarOfertasPorTierImagem(
      lista,
      (a, b) => a.preco - b.preco || b.confirmacoes - a.confirmacoes,
      cat.imagensProduto,
      ctxImagem,
    );
  }, [ofertas, perfil, cat.imagensProduto, ctxImagem]);

  if (!perfil) {
    return (
      <Tela aba={false}>
        <Box sx={{ maxWidth: 640, mx: 'auto', width: '100%', px: { xs: '16px', md: '28px' }, py: 3 }}>
          <Voltar redondo />
          <Box sx={{ mt: 2, p: 3, borderRadius: '18px', bgcolor: c.paper, boxShadow: sh.card, textAlign: 'center' }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                bgcolor: c.paper2,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 1.5,
              }}
            >
              <Icon name="blur" size={28} color={c.muted} />
            </Box>
            <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 22, color: c.navy }}>
              Perfil não disponível
            </Typography>
            <Typography sx={{ fontSize: 15, color: c.muted, mt: 0.75 }}>
              Autores anônimos não têm perfil público e não podem ser seguidos.
            </Typography>
            <Button size="compact" sx={{ mt: 2 }} onClick={() => nav('/')}>
              Voltar para ofertas
            </Button>
          </Box>
        </Box>
      </Tela>
    );
  }

  const verificado = temSeloVerificado(flags, perfil);
  const seguindo = !ehProprio && seguindoColaborador(perfil.id);
  const totalSeguidores = ehProprio ? perfil.seguidores : seguidoresColaborador(perfil);

  const onToggleSeguir = () => {
    requireAuth(
      () => { toggleSeguirColaborador(perfil.id); },
      `Entre na sua conta para seguir ${perfil.nome}.`,
    );
  };

  return (
    <Tela aba={false}>
      <PullToRefreshAtivo habilitado>
      <Box sx={{ maxWidth: 1060, mx: 'auto', width: '100%', px: { xs: '16px', md: '28px' }, py: { xs: '10px', md: '20px' }, pb: 5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', mb: 2 }}>
          <Voltar redondo />
          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.title,
              fontWeight: 800,
              fontSize: { xs: 21, md: 26 },
              color: c.navy,
              flex: 1,
            }}
          >
            Perfil do colaborador
          </Typography>
        </Box>

        {/* Cartão de cabeçalho do perfil público */}
        <Box
          sx={{
            p: { xs: '16px', md: '22px' },
            borderRadius: '20px',
            background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`,
            boxShadow: sh.card,
            border: `1px solid ${c.borda}`,
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, gap: '16px' }}>
            <Box
              sx={{
                width: 84,
                height: 84,
                borderRadius: '50%',
                overflow: 'hidden',
                border: `4px solid ${verificado ? c.azul : c.orange}`,
                bgcolor: c.azulClaro,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 'none',
                boxShadow: sh.raised,
              }}
            >
              {perfil.foto ? (
                <Box
                  component="img"
                  src={perfil.foto}
                  alt={perfil.nome}
                  referrerPolicy="no-referrer"
                  sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <Art name={perfil.avatarArte ?? 'avatarLucia'} w={76} semSelo />
              )}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <Typography
                  component="h2"
                  sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: { xs: 24, md: 28 }, color: c.navy, lineHeight: 1.1 }}
                >
                  {perfil.nome}
                </Typography>
                {verificado && <SeloVerificado />}
              </Box>
              {perfil.bairro && (
                <Typography sx={{ fontSize: 14, fontWeight: 700, color: c.muted, mt: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Icon name="map" size={14} color={c.orange} />
                  {perfil.bairro}
                </Typography>
              )}
              {verificado && (
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: c.azul, mt: '4px' }}>
                  Colaborador verificado da comunidade
                </Typography>
              )}
            </Box>

            {flags.seguirColaboradores && !ehProprio && (
              <Button
                variant={seguindo ? 'outlined' : 'contained'}
                color={seguindo ? 'success' : 'primary'}
                size="compact"
                aria-pressed={seguindo}
                onClick={onToggleSeguir}
                startIcon={<Icon name={seguindo ? 'check' : 'plus'} size={18} color={seguindo ? c.green : c.branco} />}
                sx={{
                  minHeight: 44,
                  px: '18px',
                  fontSize: 15,
                  borderRadius: '22px',
                  flex: 'none',
                  alignSelf: { xs: 'stretch', sm: 'center' },
                }}
              >
                {seguindo ? 'Seguindo' : 'Seguir'}
              </Button>
            )}
          </Box>

          {/* Métricas públicas */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '10px',
              mt: '16px',
            }}
          >
            <Box
              sx={{
                bgcolor: c.paper,
                borderRadius: '14px',
                p: '12px 14px',
                border: `1px solid ${c.borda}`,
                boxShadow: sh.inset,
              }}
            >
              <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 24, color: c.navy, lineHeight: 1.1 }}>
                {perfil.ofertasAprovadas}
              </Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: c.muted }}>
                {perfil.ofertasAprovadas === 1 ? 'Oferta aprovada' : 'Ofertas aprovadas'}
              </Typography>
            </Box>
            <Box
              sx={{
                bgcolor: c.paper,
                borderRadius: '14px',
                p: '12px 14px',
                border: `1px solid ${c.borda}`,
                boxShadow: sh.inset,
              }}
            >
              <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 24, color: c.navy, lineHeight: 1.1 }}>
                {totalSeguidores}
              </Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: c.muted }}>
                {totalSeguidores === 1 ? 'Seguidor' : 'Seguidores'}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Lista de ofertas aprovadas públicas */}
        <Box sx={{ mt: 3 }}>
          <Typography variant="sec" component="h2" sx={{ fontSize: 21, mb: '12px' }}>
            Ofertas aprovadas ({ofertasPublicas.length})
          </Typography>
          {ofertasPublicas.length > 0 ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: '14px', md: '18px' } }}>
              {ofertasPublicas.map((o) => <CartaoOferta key={o.id} o={o} />)}
            </Box>
          ) : (
            <Box sx={{ p: 3, borderRadius: '16px', bgcolor: c.paper, boxShadow: sh.card, textAlign: 'center' }}>
              <Typography sx={{ fontSize: 15, color: c.muted, fontWeight: 700 }}>
                Nenhuma oferta pública aprovada listada no momento.
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
      </PullToRefreshAtivo>
    </Tela>
  );
}
