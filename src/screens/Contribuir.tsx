import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, InputAdornment, MenuItem, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { CHECKBOX_MENSALIDADE, CLAUSULA_MENSALIDADE_LOJA } from '../config/termosTextos';
import { useFeatureFlags, usePermissions } from '../config/useFeatureFlag';
import { NOME_ANONIMO } from '../components/AutorOferta';
import { CampoLocalizacao } from '../components/CampoLocalizacao';
import { Tela } from '../components/Layout';
import { Art, Icon, Selo, Voltar } from '../components/ui';
import { useApp } from '../data/store';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { camposCadastroIncompletos, perfilCadastroCompleto } from '../data/perfilComplementar';
import type { Categoria, Mercado, Oferta, RelacaoComLoja } from '../data/types';
import { CENTRO_SANTOS, brl, distancia, distanciaMercadoM } from '../data/util';
import { c, sh } from '../theme';

/** Reduz a foto para caber no localStorage (lado maior 640 px, JPEG). */
async function reduzir(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = url; });
    const k = Math.min(1, 640 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.72);
  } finally { URL.revokeObjectURL(url); }
}

const NUM = (ativo: boolean, feito: boolean) => ({ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20, flex: 'none', bgcolor: feito ? c.verde : ativo ? c.azul : c.azulClaro, color: feito || ativo ? '#fff' : c.azulNoite });

function Passo({ n, ativo, feito, titulo, sub, children }: { n: number; ativo: boolean; feito: boolean; titulo: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <Box component="section" aria-current={ativo ? 'step' : undefined} sx={{ border: ativo ? `2px solid ${c.orange}` : 'none', borderRadius: ativo ? '18px' : '16px', p: '12px 14px', mt: ativo ? '12px' : '10px', background: `linear-gradient(180deg, #fff, ${c.paper2})`, boxShadow: sh.card }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: ativo ? '10px' : '12px' }}>
        <Box sx={NUM(ativo, feito)}>{feito ? <Icon name="check" size={22} /> : n}</Box>
        <Box><Typography sx={{ fontWeight: 700, fontSize: ativo ? 20 : 19 }}>{titulo}</Typography>{sub && !ativo && <Typography sx={{ fontSize: 16, color: c.cinza }}>{sub}</Typography>}</Box>
      </Box>
      {ativo && children}
    </Box>
  );
}

export default function Contribuir() {
  const { cat, e, set, pontuar, avisar } = useApp();
  const { coords, distanciaEfetiva } = useGeolocalizacao();
  const { user, openLoginModal } = useAuth();
  const flags = useFeatureFlags();
  const { can, guard } = usePermissions();
  const podePostar = can('postarOferta');
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const mercadoPre = searchParams.get('mercado') ?? searchParams.get('mercadoId') ?? '';
  const [passo, setPasso] = useState(1);
  const [foto, setFoto] = useState<string | null>(null);
  const mercadosOrdenados = useMemo(
    () => [...cat.mercados].sort((a, b) => distanciaEfetiva(a) - distanciaEfetiva(b)),
    [cat.mercados, distanciaEfetiva],
  );
  const mercadoInicial = cat.mercados.find((x) => x.id === mercadoPre)?.id ?? mercadosOrdenados[0]?.id ?? cat.mercados[0].id;
  const mercadoFixo = !!mercadoPre && cat.mercados.some((x) => x.id === mercadoPre);
  const [mercadoId, setMercadoId] = useState(mercadoInicial);
  const [confirmarLojaPerto, setConfirmarLojaPerto] = useState<Mercado | null>(null);
  const passo2Visitado = useRef(false);
  const [produto, setProduto] = useState('');
  const [preco, setPreco] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('mercearia');
  const [publicarAnonimo, setPublicarAnonimo] = useState<boolean>(!!e.postagemAnonimaPadrao);
  const [salvarPadrao, setSalvarPadrao] = useState<boolean>(false);
  const [aceite, setAceite] = useState(false);
  const [relacaoComLoja, setRelacaoComLoja] = useState<RelacaoComLoja>('cliente');
  const [aceiteMensalidade, setAceiteMensalidade] = useState(false);
  const [modalLoja, setModalLoja] = useState(false);
  const [nomeLoja, setNomeLoja] = useState('');
  const [enderecoLoja, setEnderecoLoja] = useState('');
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  const valor = Number(preco.replace(/[^\d,.]/g, '').replace(',', '.'));
  const publicacaoOficial = relacaoComLoja === 'funcionario' || relacaoComLoja === 'dono';
  const perfilOk = perfilCadastroCompleto(user, e.perfilComplementar);
  const passo2ok = produto.trim().length >= 2 && valor > 0 && (!publicacaoOficial || perfilOk);
  const m = cat.mercados.find((x) => x.id === mercadoId) ?? mercadosOrdenados[0] ?? cat.mercados[0];

  useEffect(() => {
    if (mercadoFixo && mercadoInicial) setMercadoId(mercadoInicial);
  }, [mercadoFixo, mercadoInicial]);

  useEffect(() => {
    if (publicacaoOficial) setPublicarAnonimo(false);
  }, [publicacaoOficial]);

  const irCompletarPerfil = () => {
    const retorno = encodeURIComponent(`/contribuir?mercado=${mercadoId}`);
    nav(`/perfil?completar=1&retorno=${retorno}`);
  };

  const tentarRelacaoOficial = (v: RelacaoComLoja) => {
    if (v === 'cliente') {
      setRelacaoComLoja(v);
      setAceiteMensalidade(false);
      return;
    }
    guard('postarOferta', () => {
      if (!perfilCadastroCompleto(user, e.perfilComplementar)) {
        avisar('Complete nome, e-mail e telefone para publicar em nome da loja.');
        irCompletarPerfil();
        return;
      }
      setRelacaoComLoja(v);
    }, 'Entre na sua conta para publicar em nome da loja.');
  };

  useEffect(() => {
    if (passo !== 2 || passo2Visitado.current || mercadoFixo) return;
    passo2Visitado.current = true;
    if (!coords) return;
    const maisPerto = mercadosOrdenados[0];
    if (!maisPerto) return;
    const d = distanciaMercadoM(maisPerto, coords);
    if (d <= 300) {
      setConfirmarLojaPerto(maisPerto);
    } else {
      setMercadoId(maisPerto.id);
    }
  }, [passo, coords, mercadosOrdenados, mercadoFixo]);

  const escolher = async (f?: File) => {
    if (!f) return;
    try { setFoto(await reduzir(f)); setPasso(2); } catch { avisar('Não deu para abrir essa foto. Tente outra.'); }
  };
  const executarPublicacao = () => {
    const anonima = flags.postagemAnonima && publicarAnonimo && !publicacaoOficial;
    const o: Oferta = {
      id: 'u-' + Date.now().toString(36),
      mercadoId,
      nome: produto.trim(),
      preco: valor,
      mediaBairro: valor,
      categoria,
      foto: 'comunidade',
      fotoUrl: foto ?? undefined,
      fonte: 'Comunidade',
      confirmacoes: 0,
      criadaPeloUsuario: true,
      emRevisao: true,
      autorId: user?.email ?? 'usuario-atual',
      anonima,
      publicadoPelaLoja: publicacaoOficial,
      relacaoComLoja,
    };
    set((s) => ({
      ...s,
      contribuicoes: [o, ...s.contribuicoes],
      ...(flags.postagemAnonima && salvarPadrao ? { postagemAnonimaPadrao: anonima } : {}),
    }));
    pontuar({ tipo: 'foto', titulo: `Foto da etiqueta: ${o.nome}`, detalhe: m.nomeCurto, pontos: cat.pontos.foto });
    avisar(`Oferta enviada para revisão! +${cat.pontos.foto} pontos.`);
    nav(`/oferta/${o.id}`, { replace: true });
  };
  const publicar = () => {
    guard('postarOferta', executarPublicacao, 'Entre na sua conta para publicar esta oferta.');
  };
  const abrirAdicionarLoja = () => {
    guard('adicionarLoja', () => setModalLoja(true), 'Entre na sua conta para adicionar uma nova loja.');
  };
  const salvarLoja = () => {
    const nome = nomeLoja.trim();
    if (nome.length < 2) return;
    const base = coords ?? CENTRO_SANTOS;
    const novaLoja: Mercado = {
      id: 'loja-' + Date.now().toString(36),
      nome,
      nomeCurto: nome,
      distanciaM: 500,
      lat: base.lat + 0.0012,
      lng: base.lng + 0.0012,
      endereco: enderecoLoja.trim() || 'Endereço informado pela comunidade',
      abertoAgora: true,
      horario: 'até 20h',
      arte: cat.mercados[0]?.arte,
      arteSemPlaca: cat.mercados[0]?.arteSemPlaca,
      pino: { x: 195, y: 360 },
      contato: {},
      ficticio: false,
    };
    set((s) => ({ ...s, mercadosAdicionados: [novaLoja, ...(s.mercadosAdicionados ?? [])] }));
    setMercadoId(novaLoja.id);
    setNomeLoja('');
    setEnderecoLoja('');
    setModalLoja(false);
    avisar(`Loja "${nome}" adicionada e selecionada!`);
  };

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, py: { xs: 0, md: 1 }, pb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Voltar />
          <Typography sx={{ fontSize: 17, fontWeight: 700, color: c.cinza }}>Passo {passo} de 3</Typography>
        </Box>
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: '6px' }}>Contribuir com uma oferta</Typography>
        <Typography sx={{ fontSize: 18, color: c.cinza }}>3 passos rápidos · ganhe <Box component="b" sx={{ color: c.laranjaTexto }}>+{cat.pontos.foto} pontos</Box> por foto verificada</Typography>

        <Box
          sx={{
            mt: '12px',
            p: '12px 14px',
            borderRadius: '16px',
            bgcolor: c.paper2,
            border: `1.5px solid ${c.borda}`,
          }}
        >
          <Typography sx={{ fontSize: 16, lineHeight: 1.35 }}>
            Representa uma loja?{' '}
            <Box component={RouterLink} to="/sou-lojista" sx={{ color: c.azul, fontWeight: 800 }}>
              Sou lojista
            </Box>{' '}
            — publique com selo &quot;Loja verificada&quot; (mensalidade conforme os Termos).
          </Typography>
        </Box>

        {!podePostar ? (
          <Box
            sx={{
              mt: '12px',
              p: '12px 14px',
              borderRadius: '18px',
              bgcolor: c.azulClaro,
              border: `1.5px solid ${c.azul}`,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <Typography sx={{ fontSize: 16, color: c.azulNoite, lineHeight: 1.3 }}>
              <b>Login necessário para publicar:</b> entre na sua conta para publicar ofertas ou adicionar uma nova loja.
            </Typography>
            <Button
              size="compact"
              onClick={() => openLoginModal({ reason: 'Entre na sua conta para publicar ofertas ou adicionar uma loja.' })}
              sx={{ flex: 'none', minHeight: 44, whiteSpace: 'nowrap' }}
            >
              Entrar agora
            </Button>
          </Box>
        ) : (
          <Typography sx={{ fontSize: 15, color: c.verde, fontWeight: 700, mt: '6px' }}>
            Conectado(a) como {user?.nome} ({user?.email})
          </Typography>
        )}

        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(ev) => escolher(ev.target.files?.[0])} />
        <input ref={galRef} type="file" accept="image/*" hidden onChange={(ev) => escolher(ev.target.files?.[0])} />

        <Passo n={1} ativo={passo === 1} feito={passo > 1 && !!foto} titulo="Tire a foto ou use a galeria" sub={foto ? <Box component="span" onClick={() => setPasso(1)} sx={{ color: c.azul, textDecoration: 'underline', cursor: 'pointer' }}>Trocar a foto</Box> : undefined}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mt: '4px' }}>
            {foto ? <Box sx={{ position: 'relative', width: 150, height: 112, borderRadius: '12px', overflow: 'hidden', flex: 'none' }}><Box component="img" src={foto} alt="Sua foto" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /><Selo tipo="comunidade" /></Box>
              : <Art name="cameraTag" w={88} h={112} />}
            <Typography sx={{ fontSize: 17, lineHeight: 1.25 }}>Mostre a <b>etiqueta com o preço</b> e o produto. Sem pessoas na foto.</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: '10px', mt: '6px' }}>
            <Button size="compact" sx={{ flex: 1 }} startIcon={<Icon name="camera" size={24} />} onClick={() => camRef.current?.click()}>Tirar foto</Button>
            <Button size="compact" variant="outlined" sx={{ flex: 1 }} startIcon={<Icon name="gallery" size={24} />} onClick={() => galRef.current?.click()}>Galeria</Button>
          </Box>
        </Passo>

        <Passo n={2} ativo={passo === 2} feito={passo > 2} titulo="Mercado, produto e preço" sub={passo > 2 ? `${m.nomeCurto} · ${produto} · ${brl(valor)}` : 'Ex.: Boa Vizinhança · Café 500 g · R$\u00a012,90'}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px', mt: '12px' }}>
            {mercadoFixo ? (
              <TextField label="Mercado" value={m.nomeCurto} disabled fullWidth helperText="Loja escolhida no perfil do mercado" />
            ) : (
              <TextField select label="Mercado" value={mercadoId} onChange={(ev) => setMercadoId(ev.target.value)}>
                {mercadosOrdenados.map((x) => (
                  <MenuItem key={x.id} value={x.id}>
                    {x.nomeCurto}
                    {coords ? ` · ${distancia(distanciaEfetiva(x))}` : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {!mercadoFixo && (
              <Button variant="outlined" size="compact" startIcon={<Icon name="plus" size={20} />} onClick={abrirAdicionarLoja} sx={{ alignSelf: 'flex-start', minHeight: 44, fontSize: 16 }}>
                Adicionar loja
              </Button>
            )}
            <Box sx={{ p: '12px', borderRadius: '14px', bgcolor: c.paper, border: `1.5px solid ${c.borda}` }}>
              <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.navy, mb: '6px' }}>Qual sua relação com a loja?</Typography>
              <RadioGroup value={relacaoComLoja} onChange={(ev) => tentarRelacaoOficial(ev.target.value as RelacaoComLoja)}>
                <FormControlLabel value="cliente" control={<Radio />} label="Sou cliente/vizinho" />
                <FormControlLabel value="funcionario" control={<Radio />} label="Sou funcionário da loja" />
                <FormControlLabel value="dono" control={<Radio />} label="Sou dono/responsável" />
              </RadioGroup>
              {publicacaoOficial && !perfilOk && (
                <Box sx={{ mt: 1, p: '10px', borderRadius: '12px', bgcolor: c.laranjaClaro, border: `1.5px solid ${c.laranja}` }}>
                  <Typography sx={{ fontSize: 15, lineHeight: 1.35 }}>
                    Para publicar em nome da loja, complete seu cadastro no Perfil: {camposCadastroIncompletos(user, e.perfilComplementar).join(', ')}.
                  </Typography>
                  <Button size="compact" sx={{ mt: 1 }} onClick={irCompletarPerfil}>Ir ao Perfil</Button>
                </Box>
              )}
              {publicacaoOficial && perfilOk && (
                <Typography sx={{ fontSize: 14, color: c.cinza, mt: '6px', lineHeight: 1.35 }}>
                  Sua oferta será exibida como <b>Publicado pela loja</b>. {CLAUSULA_MENSALIDADE_LOJA}
                </Typography>
              )}
            </Box>
            <TextField label="Produto" placeholder="Ex.: Café 500 g" value={produto} onChange={(ev) => setProduto(ev.target.value)} />
            <TextField label="Preço" placeholder="12,90" value={preco} onChange={(ev) => setPreco(ev.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal' }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }} />
            <TextField select label="Categoria" value={categoria} onChange={(ev) => setCategoria(ev.target.value as Categoria)}>
              <MenuItem value="hortifruti">Hortifrúti</MenuItem><MenuItem value="acougue">Açougue</MenuItem><MenuItem value="limpeza">Limpeza</MenuItem><MenuItem value="mercearia">Mercearia</MenuItem>
            </TextField>
            <Box sx={{ display: 'flex', gap: '10px' }}>
              <Button variant="outlined" size="compact" sx={{ flex: 1 }} onClick={() => setPasso(1)}>Voltar</Button>
              <Button size="compact" sx={{ flex: 1 }} disabled={!passo2ok} onClick={() => setPasso(3)}>Continuar</Button>
            </Box>
          </Box>
        </Passo>

        <Passo n={3} ativo={passo === 3} feito={false} titulo="Publicar">
          {publicacaoOficial && (
            <FormControlLabel
              sx={{ mt: 1, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { fontSize: 16, pt: '6px', lineHeight: 1.35 } }}
              control={<Checkbox checked={aceiteMensalidade} onChange={(ev) => setAceiteMensalidade(ev.target.checked)} sx={{ '& svg': { fontSize: 30 } }} />}
              label={CHECKBOX_MENSALIDADE}
            />
          )}
          {flags.postagemAnonima && !publicacaoOficial && (
            <Box sx={{ mt: 1.5, p: '12px', borderRadius: '14px', bgcolor: c.paper, border: `1.5px solid ${c.borda}` }}>
              <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.navy, mb: '6px' }}>
                Como você quer aparecer nesta oferta?
              </Typography>
              <RadioGroup
                value={publicarAnonimo ? 'anonimo' : 'perfil'}
                onChange={(ev) => setPublicarAnonimo(ev.target.value === 'anonimo')}
              >
                <FormControlLabel
                  value="perfil"
                  control={<Radio />}
                  sx={{ alignItems: 'flex-start', m: 0, py: '4px', '& .MuiFormControlLabel-label': { pt: '6px' } }}
                  label={
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.grafite, lineHeight: 1.2 }}>
                        Com meu perfil (nome e foto)
                      </Typography>
                      <Typography sx={{ fontSize: 13.5, color: c.cinza }}>
                        Exibe {user?.nome ?? 'seu nome'} e sua foto; outros vizinhos podem ver seu perfil público.
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  value="anonimo"
                  control={<Radio />}
                  sx={{ alignItems: 'flex-start', m: 0, py: '4px', '& .MuiFormControlLabel-label': { pt: '6px' } }}
                  label={
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.grafite, lineHeight: 1.2 }}>
                        Publicar como anônimo
                      </Typography>
                      <Typography sx={{ fontSize: 13.5, color: c.cinza }}>
                        Aparece publicamente como “{NOME_ANONIMO}” e não entra em feeds de seguidores.
                      </Typography>
                    </Box>
                  }
                />
              </RadioGroup>
              <FormControlLabel
                sx={{ mt: '4px', '& .MuiFormControlLabel-label': { fontSize: 14.5, fontWeight: 700, color: c.azulNoite } }}
                control={<Checkbox size="small" checked={salvarPadrao} onChange={(ev) => setSalvarPadrao(ev.target.checked)} />}
                label="Salvar esta escolha como padrão no meu Perfil (alterável depois)"
              />
            </Box>
          )}
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: c.azulNoite, bgcolor: c.azulClaro, borderLeft: `3px solid ${c.laranja}`, borderRadius: '8px', px: '10px', py: '8px', mt: 1.25, lineHeight: 1.35 }}>
            Consentimento: o ID do autor fica guardado para moderação (mesmo em ofertas anônimas), e você responde pelo que publica. Toda oferta passa por revisão antes de ir ao ar.
          </Typography>
          <FormControlLabel sx={{ mt: 1, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { fontSize: 17, pt: '8px' } }}
            control={<Checkbox checked={aceite} onChange={(ev) => setAceite(ev.target.checked)} sx={{ '& svg': { fontSize: 34 } }} />}
            label="Concordo: a foto fica pública, meu ID fica registrado para moderação e eu respondo pelo que posto." />
          <Typography sx={{ fontSize: 13.5, color: c.cinza, mt: 1, lineHeight: 1.35 }}>
            Ao publicar, você também confirma os{' '}
            <Box component={RouterLink} to="/termos" sx={{ fontWeight: 800, color: c.azul }}>
              Termos de uso
            </Box>
            , inclusive a regra de mensalidade para participação oficial da loja.
          </Typography>
          <Button
            fullWidth
            sx={{ mt: 1 }}
            disabled={!aceite || !foto || !passo2ok || (publicacaoOficial && !aceiteMensalidade)}
            onClick={publicar}
          >
            Publicar oferta
          </Button>
        </Passo>

        <Box sx={{ bgcolor: c.laranjaClaro, border: `2px solid ${c.laranja}`, borderRadius: '18px', p: '10px 12px', mt: '10px', fontSize: 17, lineHeight: 1.3, '& > div': { display: 'flex', gap: '6px' } }}>
          <Typography component="h2" sx={{ fontWeight: 700, fontSize: 19, color: c.grafite, mb: '4px' }}>Antes de enviar, combinado?</Typography>
          <div><Icon name="check" size={20} color={c.verde} /><span><b>Pode:</b> etiqueta, gôndola e produto.</span></div>
          <div><Icon name="x" size={20} color={c.vermelho} /><span><b>Não pode:</b> pessoas, rostos e documentos.</span></div>
          <div><Icon name="shield" size={20} color={c.azulNoite} /><span>Evite fotografar pessoas, placas de carro ou documentos.</span></div>
          <div><Icon name="shield" size={20} color={c.azulNoite} /><span>A foto fica pública com o selo “Foto da comunidade”, e você responde pelo que envia.</span></div>
        </Box>
      </Box>

      <Dialog open={!!confirmarLojaPerto} onClose={() => setConfirmarLojaPerto(null)} fullWidth maxWidth="xs">
        <DialogTitle>Loja mais perto</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 17, lineHeight: 1.35 }}>
            Você está no <b>{confirmarLojaPerto?.nomeCurto}</b>? Podemos selecionar este mercado para a sua oferta.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" size="compact" onClick={() => setConfirmarLojaPerto(null)}>Escolher outro</Button>
          <Button
            size="compact"
            onClick={() => {
              if (confirmarLojaPerto) setMercadoId(confirmarLojaPerto.id);
              setConfirmarLojaPerto(null);
            }}
          >
            Sim, é aqui
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={modalLoja} onClose={() => setModalLoja(false)} fullWidth maxWidth="xs">
        <DialogTitle>Adicionar nova loja</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: '8px !important' }}>
          <TextField
            label="Nome da loja ou mercado"
            placeholder="Ex.: Mercadinho do João"
            value={nomeLoja}
            onChange={(ev) => setNomeLoja(ev.target.value)}
            autoFocus
            fullWidth
          />
          <CampoLocalizacao
            value={enderecoLoja}
            onChange={setEnderecoLoja}
            onSelect={(sel) => setEnderecoLoja(sel.rotulo)}
            placeholder="Endereço ou bairro (opcional)"
            autoComplete="street-address"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" size="compact" onClick={() => setModalLoja(false)}>Cancelar</Button>
          <Button size="compact" disabled={nomeLoja.trim().length < 2} onClick={salvarLoja}>Salvar loja</Button>
        </DialogActions>
      </Dialog>
    </Tela>
  );
}
