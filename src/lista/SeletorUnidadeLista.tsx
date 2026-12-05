import { Box, Button, ButtonBase, Drawer, Typography } from '@mui/material';
import { LogoLoja } from '../components/ui';
import type { Mercado } from '../data/types';
import { distancia } from '../data/util';
import { c, fonts, sh } from '../theme';
import type { OpcaoUnidadeLista } from './resolverLinhaLista';

export function SeletorUnidadeLista({
  aberto,
  onFechar,
  tituloRede,
  mercadoAtualId,
  opcoes,
  temUnidadesParciais,
  onEscolher,
}: {
  aberto: boolean;
  onFechar: () => void;
  tituloRede: string;
  mercadoAtualId?: string;
  opcoes: OpcaoUnidadeLista[];
  /** Quando itens do grupo não compartilham todas as unidades. */
  temUnidadesParciais: boolean;
  onEscolher: (mercadoId: string) => void;
}) {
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
          boxShadow: sh.card,
          border: `2px solid ${c.borda}`,
          bgcolor: c.paper,
        },
      }}
    >
      <Box role="dialog" aria-labelledby="seletor-unidade-lista-titulo">
        <Typography
          id="seletor-unidade-lista-titulo"
          sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 20, color: c.navy, mb: 0.5 }}
        >
          Escolher unidade
        </Typography>
        <Typography sx={{ fontSize: 14, color: c.muted, mb: 1.5 }}>
          {tituloRede}
        </Typography>
        {temUnidadesParciais && (
          <Typography sx={{ fontSize: 13, color: c.laranjaTexto, fontWeight: 700, mb: 1 }}>
            Alguns itens só valem em parte das unidades — marcamos os que não valem na loja escolhida.
          </Typography>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '50vh', overflowY: 'auto' }}>
          {opcoes.map((op) => (
            <OpcaoUnidadeLinha
              key={op.mercadoId}
              op={op}
              selecionado={op.mercadoId === mercadoAtualId}
              onEscolher={() => {
                onEscolher(op.mercadoId);
                onFechar();
              }}
            />
          ))}
        </Box>

        <Button fullWidth variant="outlined" size="compact" sx={{ mt: 2, minHeight: 44 }} onClick={onFechar}>
          Fechar
        </Button>
      </Box>
    </Drawer>
  );
}

function OpcaoUnidadeLinha({
  op,
  selecionado,
  onEscolher,
}: {
  op: OpcaoUnidadeLista;
  selecionado: boolean;
  onEscolher: () => void;
}) {
  const m: Mercado = op.mercado;
  return (
    <ButtonBase
      onClick={onEscolher}
      aria-current={selecionado ? 'true' : undefined}
      sx={{
        width: '100%',
        textAlign: 'left',
        borderRadius: '14px',
        px: '14px',
        py: '12px',
        minHeight: 56,
        alignItems: 'flex-start',
        flexDirection: 'column',
        gap: '4px',
        border: `2px solid ${selecionado ? c.navy : c.borda}`,
        bgcolor: selecionado ? 'linear-gradient(180deg, #eef3fb, #e3ecf8)' : 'linear-gradient(180deg, #fffdf4, #f7f1e3)',
        boxShadow: selecionado ? sh.raised : 'none',
      }}
    >
      <Box sx={{ display: 'flex', width: '100%', alignItems: 'center', gap: '8px' }}>
        <LogoLoja m={m} size={24} />
        <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 16, color: c.navy, flex: 1 }}>
          {m.nomeCurto}
        </Typography>
        <Typography sx={{ fontSize: 13, fontWeight: 800, color: c.muted, whiteSpace: 'nowrap' }}>
          {distancia(op.distM)}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        {m.abertoAgora && (
          <Box
            component="span"
            sx={{
              fontSize: 11,
              fontWeight: 800,
              color: c.green,
              bgcolor: c.verdeClaro,
              px: '8px',
              py: '2px',
              borderRadius: '99px',
            }}
          >
            Aberto agora
          </Box>
        )}
        {!op.validaParaTodos && (
          <Box component="span" sx={{ fontSize: 11.5, fontWeight: 700, color: c.muted }}>
            Nem todos os itens do grupo
          </Box>
        )}
      </Box>
    </ButtonBase>
  );
}