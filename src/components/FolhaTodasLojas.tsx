import { Box, Button, ButtonBase, Drawer, InputAdornment, InputBase, Skeleton, Typography } from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { montarGruposFolhaLojas, rotuloContagemOfertas, type LojaListaItem } from '../data/lojasHome';
import type { Mercado, Oferta } from '../data/types';
import { distancia } from '../data/util';
import { c, fonts, sh } from '../theme';
import { Icon, LogoLoja } from './ui';

export function FolhaTodasLojas({
  aberto,
  onFechar,
  mercados,
  ofertas,
  dist,
  lojaSelecionada,
  onSelecionar,
  onLimpar,
  carregando = false,
}: {
  aberto: boolean;
  onFechar: () => void;
  mercados: readonly Mercado[];
  ofertas: readonly Oferta[];
  dist: (m: Mercado) => number;
  lojaSelecionada: string | null;
  onSelecionar: (id: string) => void;
  onLimpar: () => void;
  carregando?: boolean;
}) {
  const [q, setQ] = useState('');
  // A folha fica montada (keepMounted), mas a contagem por loja só é feita com ela aberta;
  // fechada, mantém o último resultado para a animação de saída não piscar.
  const ultimosGrupos = useRef<ReturnType<typeof montarGruposFolhaLojas> | null>(null);
  const gruposAbertos = useMemo(
    () => (aberto ? montarGruposFolhaLojas(mercados, ofertas, dist, q) : null),
    [aberto, mercados, ofertas, dist, q],
  );
  if (gruposAbertos) ultimosGrupos.current = gruposAbertos;
  const grupos = gruposAbertos ?? ultimosGrupos.current ?? [];
  const total = grupos.reduce((s, g) => s + g.itens.length, 0);

  return (
    <Drawer
      anchor="bottom"
      open={aberto}
      onClose={onFechar}
      slotProps={{ root: { keepMounted: true } }}
      sx={{
        '& .MuiDrawer-paper': {
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          px: 2,
          pt: 2,
          pb: 3,
          maxWidth: 480,
          mx: 'auto',
          width: '100%',
          maxHeight: '88vh',
          boxShadow: sh.card,
          border: `2px solid ${c.borda}`,
          bgcolor: c.paper,
        },
      }}
    >
      <Box role="dialog" aria-labelledby="folha-todas-lojas-titulo" sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: '84vh' }}>
        <Box sx={{ width: 40, height: 4, borderRadius: 99, bgcolor: c.borda, mx: 'auto', mb: 1.5 }} aria-hidden />
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <Typography
            id="folha-todas-lojas-titulo"
            sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 20, color: c.navy, lineHeight: 1.2 }}
          >
            Todas as lojas
          </Typography>
          <ButtonBase
            onClick={onFechar}
            aria-label="Fechar"
            sx={{ flex: 'none', width: 44, height: 44, borderRadius: '99px', color: c.navy }}
          >
            <Icon name="x" size={20} color={c.navy} />
          </ButtonBase>
        </Box>

        <InputBase
          value={q}
          onChange={(ev) => setQ(ev.target.value)}
          placeholder="Buscar loja, rede ou bairro"
          type="search"
          inputProps={{ 'aria-label': 'Buscar loja, rede ou bairro' }}
          startAdornment={
            <InputAdornment position="start" sx={{ mr: '6px' }}>
              <Icon name="search" size={18} color={c.muted} />
            </InputAdornment>
          }
          sx={{
            mb: 1.5,
            px: '12px',
            minHeight: 44,
            borderRadius: '14px',
            bgcolor: c.paper2,
            boxShadow: sh.inset,
            fontSize: 15,
            fontWeight: 700,
            color: c.navy,
          }}
        />

        {lojaSelecionada && (
          <Button
            variant="outlined"
            size="compact"
            onClick={() => {
              onLimpar();
              onFechar();
            }}
            sx={{ mb: 1.5, minHeight: 44, alignSelf: 'flex-start' }}
          >
            Limpar filtro de loja
          </Button>
        )}

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', pr: '2px' }}>
          {carregando ? (
            <EsqueletoFolhaLojas />
          ) : total === 0 ? (
            <Typography sx={{ fontSize: 14.5, color: c.muted, py: 2 }}>
              Nenhuma loja encontrada com essa busca.
            </Typography>
          ) : (
            grupos.map((grupo) => (
              <Box key={grupo.rede} component="section" aria-label={grupo.rede}>
                <Typography
                  sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 13, color: c.muted, letterSpacing: 0.3, mb: '8px', textTransform: 'uppercase' }}
                >
                  {grupo.rede}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {grupo.itens.map((item) => (
                    <LinhaLoja
                      key={item.mercado.id}
                      item={item}
                      selecionado={item.mercado.id === lojaSelecionada}
                      onEscolher={() => {
                        onSelecionar(item.mercado.id);
                        onFechar();
                      }}
                    />
                  ))}
                </Box>
              </Box>
            ))
          )}
        </Box>
      </Box>
    </Drawer>
  );
}

function LinhaLoja({
  item,
  selecionado,
  onEscolher,
}: {
  item: LojaListaItem;
  selecionado: boolean;
  onEscolher: () => void;
}) {
  const m = item.mercado;
  const semOferta = item.ofertasVigentes === 0;
  return (
    <ButtonBase
      onClick={onEscolher}
      aria-current={selecionado ? 'true' : undefined}
      sx={{
        width: '100%',
        textAlign: 'left',
        borderRadius: '14px',
        px: '12px',
        py: '10px',
        minHeight: 64,
        alignItems: 'center',
        gap: '10px',
        border: `2px solid ${selecionado ? c.navy : c.borda}`,
        background: selecionado
          ? 'linear-gradient(180deg, #eef3fb, #e3ecf8)'
          : 'linear-gradient(180deg, #fffdf4, #f7f1e3)',
        boxShadow: selecionado ? sh.raised : 'none',
        opacity: semOferta ? 0.88 : 1,
      }}
    >
      <LogoLoja m={m} size={40} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 16, color: c.navy, lineHeight: 1.15 }}>
          {m.nomeCurto}
        </Typography>
        <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.muted, mt: '2px' }}>
          {item.bairroCidade}
          {' · '}
          {distancia(item.distM)}
        </Typography>
        {semOferta ? (
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: c.laranjaTexto, mt: '2px' }}>
            Sem ofertas vigentes no momento
          </Typography>
        ) : (
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: c.navy, mt: '2px' }}>
            {rotuloContagemOfertas(item.ofertasVigentes)}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  );
}

export function EsqueletoFolhaLojas() {
  return (
    <Box aria-hidden sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {Array.from({ length: 6 }, (_, i) => (
        <Box
          key={i}
          sx={{
            display: 'flex',
            gap: '10px',
            alignItems: 'center',
            px: '12px',
            py: '10px',
            borderRadius: '14px',
            border: `2px solid ${c.borda}`,
            background: 'linear-gradient(180deg, #fffdf4, #f7f1e3)',
          }}
        >
          <Skeleton animation="wave" variant="rounded" width={40} height={40} sx={{ flex: 'none', borderRadius: '10px' }} />
          <Box sx={{ flex: 1 }}>
            <Skeleton animation="wave" width="55%" height={18} />
            <Skeleton animation="wave" width="70%" height={14} sx={{ mt: '4px' }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
