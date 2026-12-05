import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Radio, RadioGroup, FormControlLabel, TextField, Typography, ButtonBase } from '@mui/material';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { AvisoResponsabilidade } from '../components/AvisoResponsabilidade';
import { Art, FotoOferta, Icon, Pill, Preco, Selo, Voltar } from '../components/ui';
import { abrirContato } from '../components/contato';
import { useApp } from '../data/store';
import { brl, distancia } from '../data/util';
import { c } from '../theme';
import type { IconName } from '../art/art';

const SRC = { display: 'inline-flex', alignItems: 'center', gap: '6px', border: `2px solid ${c.azul}`, color: c.azulNoite, borderRadius: '12px', px: '10px', py: '6px', fontWeight: 700, fontSize: 17, minHeight: 48, fontFamily: 'inherit' } as const;

export default function Detalhe() {
  const { id = '' } = useParams();
  const app = useApp();
  const { oferta, mercado, e, set, toggleJoinha, confirmacoes, cat, avisar, pontuar } = app;
  const nav = useNavigate();
  const o = oferta(id);
  const [reportar, setReportar] = useState(false);
  const [motivo, setMotivo] = useState<'acabou' | 'divergente'>('acabou');
  const [precoVisto, setPrecoVisto] = useState('');
  const [comentario, setComentario] = useState('');

  if (!o) return <Tela><Box sx={{ p: 3 }}><Typography variant="h2">Oferta não encontrada</Typography><Button sx={{ mt: 2 }} onClick={() => nav('/')}>Voltar ao início</Button></Box></Tela>;
  const m = mercado(o.mercadoId)!;
  const seguindo = e.ofertasSeguidas.includes(o.id);
  const dei = !!e.joinhas[o.id];
  const reportado = e.reportes[o.id];
  const economia = o.mediaBairro - o.preco;
  const comentarios = [...e.comentarios.filter((x) => x.ofertaId === o.id), ...cat.comentarios.filter((x) => x.ofertaId === o.id)];
  const fotos = comentarios.filter((x) => x.foto);
  const n = confirmacoes(o);

  const seguir = () => {
    set((s) => ({ ...s, ofertasSeguidas: seguindo ? s.ofertasSeguidas.filter((x) => x !== o.id) : [...s.ofertasSeguidas, o.id] }));
    avisar(seguindo ? 'Você deixou de seguir esse item.' : 'Pronto! Vamos avisar quando esse item entrar em oferta.');
  };
  const enviarReporte = () => {
    set((s) => ({ ...s, reportes: { ...s.reportes, [o.id]: motivo } }));
    pontuar({ tipo: 'reporte', titulo: `${motivo === 'acabou' ? 'Avisou que acabou' : 'Preço divergente'}: ${o.nome}`, detalhe: `${m.nomeCurto}${precoVisto ? ` · viu ${precoVisto}` : ''} · aguardando confirmação`, pontos: cat.pontos.reporte, pendente: true });
    setReportar(false);
    avisar(`Obrigado! Quando outros vizinhos confirmarem, você ganha +${cat.pontos.reporte} pontos.`);
  };
  const comentar = () => {
    const t = comentario.trim(); if (!t) return;
    set((s) => ({ ...s, comentarios: [{ id: Date.now().toString(36), ofertaId: o.id, autor: app.cat.usuario.nome, texto: t, quando: 'agora' }, ...s.comentarios] }));
    pontuar({ tipo: 'comentario', titulo: `Comentário: ${o.nome}`, detalhe: m.nomeCurto, pontos: cat.pontos.comentario });
    setComentario('');
    avisar(`Comentário publicado. +${cat.pontos.comentario} pontos!`);
  };
  const fonteIcon: IconName = o.fonte === 'Site' ? 'globe' : o.fonte === 'Instagram' ? 'insta' : 'camera';

  return (
    <Tela aba={false} semAviso rodape={
      <Box sx={{ flex: 'none', bgcolor: '#fff', borderTop: `2px solid ${c.borda}`, p: '10px 16px 18px', display: { xs: 'flex', md: 'none' }, gap: '10px' }}>
        <Button color="success" sx={{ flex: 1, ...(dei && { bgcolor: c.verdeClaro, color: c.verde, border: `2.5px solid ${c.verde}`, '&:hover': { bgcolor: c.verdeClaro } }) }} aria-pressed={dei} onClick={() => toggleJoinha(o)} startIcon={dei ? <Icon name="check" size={26} /> : <Art name="thumbs" w={26} />}>
          {dei ? 'Você confirmou' : 'Valeu! (Joinha)'}
        </Button>
        <Button variant="outlined" color="error" sx={{ flex: 1 }} onClick={() => setReportar(true)} disabled={!!reportado} startIcon={<Art name="alert" w={24} />}>
          {reportado ? 'Aviso enviado' : 'Acabou / Divergente'}
        </Button>
      </Box>
    }>
      <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: { xs: '8px 16px 8px', md: '16px 28px 12px' } }}>
        <Voltar />
        <Pill onClick={seguir} aria-pressed={seguindo} sx={{ border: `2px solid ${seguindo ? c.vermelho : c.borda}`, bgcolor: seguindo ? '#FDECEA' : '#fff', color: c.grafite }}>
          <Icon name="heart" size={20} color={c.vermelho} /> {seguindo ? 'Seguindo' : 'Seguir item'}
        </Pill>
      </Box>

      <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: '440px 1fr' }, gap: { md: 4 }, px: { xs: '16px', md: '28px' }, pb: 5 }}>
        {/* Coluna 1 no Desktop: Foto, Contatos e Ações de Confirmação */}
        <Box>
          <FotoOferta o={o} w="100%" h={220} artW={o.arte === 'coffeeSmall' ? 190 : 150} grande />

          <Box sx={{ display: 'flex', gap: '8px', mt: '14px', alignItems: 'center' }}>
            <Typography component="span" sx={{ fontSize: 17, width: 72, color: c.cinza }}>Fonte:</Typography>
            {o.fonte === 'Comunidade'
              ? <Box component="span" sx={{ ...SRC, textDecoration: 'none' }}><Icon name={fonteIcon} size={20} /> Comunidade</Box>
              : <>
                <ButtonBase sx={{ ...SRC, textDecoration: 'underline' }} onClick={() => abrirContato(m, 'instagram', avisar)}><Icon name="insta" size={20} /> Instagram</ButtonBase>
                <ButtonBase sx={{ ...SRC, textDecoration: 'underline' }} onClick={() => abrirContato(m, 'site', avisar)}><Icon name="globe" size={20} /> Site</ButtonBase>
              </>}
          </Box>
          <Box sx={{ display: 'flex', gap: '8px', mt: '8px', alignItems: 'center' }}>
            <Typography component="span" sx={{ fontSize: 17, width: 72, color: c.cinza }}>Contato:</Typography>
            <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'whatsapp', avisar)}><Icon name="chat" size={20} /> WhatsApp</ButtonBase>
            <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'ligar', avisar)}><Icon name="phone" size={20} /> Ligar</ButtonBase>
          </Box>

          {/* Botões de Ação no Desktop (embaixo da foto) */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: '10px', mt: 3 }}>
            <Button color="success" sx={{ flex: 1.2, minHeight: 56, ...(dei && { bgcolor: c.verdeClaro, color: c.verde, border: `2.5px solid ${c.verde}`, '&:hover': { bgcolor: c.verdeClaro } }) }} aria-pressed={dei} onClick={() => toggleJoinha(o)} startIcon={dei ? <Icon name="check" size={26} /> : <Art name="thumbs" w={26} />}>
              {dei ? 'Você confirmou' : 'Valeu! (Joinha)'}
            </Button>
            <Button variant="outlined" color="error" sx={{ flex: 1, minHeight: 56 }} onClick={() => setReportar(true)} disabled={!!reportado} startIcon={<Art name="alert" w={24} />}>
              {reportado ? 'Aviso enviado' : 'Acabou / Divergente'}
            </Button>
          </Box>
        </Box>

        {/* Coluna 2 no Desktop: Detalhes, Preço, Economia e Comunidade */}
        <Box sx={{ mt: { xs: '12px', md: 0 } }}>
          <Typography variant="h1" sx={{ fontFamily: 'Atkinson Hyperlegible', fontWeight: 700, fontSize: { xs: 22, md: 26 }, color: c.grafite, lineHeight: 1.3 }}>{o.nome}</Typography>
          <Typography component={Link} to={`/mercado/${m.id}`} sx={{ fontSize: 18, color: c.cinza, textDecoration: 'none', display: 'inline-block', mt: '2px' }}>{m.nome} · {distancia(m.distanciaM)}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '10px', mt: '4px' }}>
            <Preco v={brl(o.preco)} size={44} />{o.validade && <Typography sx={{ fontSize: 17, color: c.cinza }}>válido até {o.validade}</Typography>}
          </Box>
          <Box sx={{ bgcolor: c.verdeClaro, borderRadius: '14px', p: '10px 14px', mt: '8px', fontSize: 18 }}>
            {economia > 0.009 ? <><Box component="b" sx={{ color: c.verde }}>{brl(economia)} abaixo da média</Box> do bairro ({brl(o.mediaBairro)})</> : <>Preço na média do bairro ({brl(o.mediaBairro)})</>}
            <Box sx={{ color: c.verde, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', fontSize: 17, mt: '2px' }}><Icon name="check" size={20} /> Confirmado por {n} {n === 1 ? 'vizinho' : 'vizinhos'} hoje</Box>
          </Box>
          <AvisoResponsabilidade variante="inline" sx={{ mt: '10px' }} />

          <Button variant="outlined" size="compact" fullWidth sx={{ mt: '14px', minHeight: 54 }} startIcon={<Icon name="list" size={24} />}
            onClick={() => { set((s) => ({ ...s, lista: [...s.lista, { id: Date.now().toString(36), texto: o.nome, feito: false }] })); avisar('Item colocado na sua lista.'); }}>
            Pôr na minha lista
          </Button>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mt: 3 }}>
            <Typography variant="sec" component="h2" sx={{ fontSize: 21 }}>Fotos da comunidade</Typography>
            <Typography sx={{ fontSize: 17, color: c.azul, fontWeight: 700 }}>{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</Typography>
          </Box>
          {comentarios.map((k, i) => (
            <Box key={k.id} sx={{ display: 'flex', gap: '10px', mt: '8px', ...(i > 0 && { borderTop: `1.5px solid ${c.borda}`, pt: '8px' }) }}>
              {k.foto && <Box sx={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', height: 96, width: 140, flex: 'none' }}><Art name={k.foto} w={140} h={96} /><Selo tipo="comunidade" /></Box>}
              <Box sx={{ flex: 1, fontSize: 17, lineHeight: 1.25 }}>
                <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center' }}><Art name="avatarAntonio" w={30} /><b>{k.autor}</b></Box>
                “{k.texto}” <Box component="span" sx={{ fontSize: 15, color: c.cinza }}>· {k.quando}</Box>
              </Box>
            </Box>
          ))}
          <Box sx={{ display: 'flex', gap: '8px', mt: 2 }}>
            <TextField fullWidth value={comentario} onChange={(ev) => setComentario(ev.target.value)} placeholder="Comente: tem estoque? preço certo?" slotProps={{ htmlInput: { 'aria-label': 'Escrever comentário', maxLength: 280 } }} />
            <Button size="compact" sx={{ flex: 'none', px: 3 }} onClick={comentar} disabled={!comentario.trim()}>Enviar</Button>
          </Box>
        </Box>
      </Box>

      <Dialog open={reportar} onClose={() => setReportar(false)} fullWidth>
        <DialogTitle>O que aconteceu?</DialogTitle>
        <DialogContent>
          <RadioGroup value={motivo} onChange={(ev) => setMotivo(ev.target.value as typeof motivo)}>
            <FormControlLabel value="acabou" control={<Radio />} label="Acabou o estoque" sx={{ minHeight: 56, '& .MuiFormControlLabel-label': { fontSize: 19 } }} />
            <FormControlLabel value="divergente" control={<Radio />} label="O preço na loja é outro" sx={{ minHeight: 56, '& .MuiFormControlLabel-label': { fontSize: 19 } }} />
          </RadioGroup>
          {motivo === 'divergente' && <TextField fullWidth label="Qual preço você viu? (opcional)" value={precoVisto} onChange={(ev) => setPrecoVisto(ev.target.value)} inputMode="decimal" sx={{ mt: 1 }} />}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" size="compact" onClick={() => setReportar(false)}>Cancelar</Button>
          <Button size="compact" onClick={enviarReporte}>Enviar aviso</Button>
        </DialogActions>
      </Dialog>
    </Tela>
  );
}
