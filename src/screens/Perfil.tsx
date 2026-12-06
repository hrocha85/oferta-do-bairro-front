import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { EditarPerfilDialog } from '../components/EditarPerfilDialog';
import { rotuloBuild } from '../config/appInfo';
import { normalizarPerfilComplementar, perfilCadastroCompleto } from '../data/perfilComplementar';
import { NOME_ANONIMO, SeloVerificado } from '../components/AutorOferta';
import { BotaoCompartilharApp } from '../components/BotaoCompartilharApp';
import { PwaInstalarPerfil } from '../components/pwa/PwaInstalarPerfil';
import { Tela } from '../components/Layout';
import { Art, Icon, Preco } from '../components/ui';
import { temSeloVerificado } from '../config/featureFlags';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { useApp } from '../data/store';
import type { Conquista } from '../data/types';
import { brl, nivelAtual, pontosFmt } from '../data/util';
import { c, sh } from '../theme';

export default function Perfil() {
  const { cat, e, set, resetar, avisar, oferta, mercado, restaurarOferta, restaurarTodasOfertas } = useApp();
  const { user, openLoginModal, logout } = useAuth();
  const flags = useFeatureFlags();
  const nav = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conquista, setConquista] = useState<Conquista | null>(null);
  const [editarPerfil, setEditarPerfil] = useState(false);
  const [genero, setGenero] = useState(cat.usuario.genero);
  const perfil = normalizarPerfilComplementar(e.perfilComplementar);
  const fotoExibir = user?.foto ?? perfil.fotoPerfil;

  useEffect(() => {
    if (searchParams.get('completar') === '1') setEditarPerfil(true);
  }, [searchParams]);

  const aoSalvarPerfil = () => {
    const retorno = searchParams.get('retorno');
    if (retorno) {
      setSearchParams({});
      nav(decodeURIComponent(retorno));
    }
  };
  const { idx, atual, prox, progresso, faltam } = nivelAtual(cat.niveis, e.pontos);
  const titulo = (n: typeof atual) => (genero === 'f' ? n.feminino : n.masculino);
  const faixa = (n: typeof atual) => (n.max === null ? `${pontosFmt(n.min)}+ pts` : `${pontosFmt(n.min)} a ${pontosFmt(n.max)} pts`);
  const verificado = temSeloVerificado(flags, { nivel: user?.nivel });
  const padraoAnonimo = !!e.postagemAnonimaPadrao;
  const ocultasIds = e.ofertasOcultas ?? [];

  return (
    <Tela>
      <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', px: { xs: '18px', md: '32px' }, py: { xs: 0, md: 3 }, pb: 5 }}>
        <Box sx={{ display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: '1fr 1fr' }, gap: { md: 4 } }}>
          {/* Coluna 1: Dados do Usuário e Níveis */}
          <Box>
            <Box sx={{ display: 'flex', gap: '14px', alignItems: 'center', mt: '4px' }}>
              <Box sx={{ position: 'relative', width: 96, height: 96, flex: 'none' }} aria-hidden>
                <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `6px solid ${c.laranja}`, bgcolor: c.azulClaro }} />
                <Box sx={{ position: 'absolute', inset: '8px', borderRadius: '50%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {fotoExibir ? (
                    <Box component="img" src={fotoExibir} alt={user?.nome ?? 'Perfil'} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />
                  ) : (
                    <Art name="avatarLucia" w={80} />
                  )}
                </Box>
                <Box sx={{ position: 'absolute', right: -6, bottom: -4 }}><Art name={`medal_${atual.id}`} w={38} /></Box>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <Typography variant="h3" component="h1" sx={{ fontSize: 26 }}>{user ? user.nome : cat.usuario.nome}</Typography>
                  {verificado && <SeloVerificado />}
                </Box>
                {user && <Typography sx={{ fontSize: 15, color: c.cinza }}>{user.email}</Typography>}
                <Typography sx={{ fontWeight: 700, fontSize: 19, color: c.laranjaTexto }}>Nível {idx + 1} · {titulo(atual)}</Typography>
                <Preco v={`${pontosFmt(e.pontos)} pontos`} size={28} sx={{ mt: '2px' }} />
              </Box>
            </Box>
            <Box sx={{ mt: '8px' }}>
              <LinearProgress variant="determinate" value={progresso} aria-label={`Progresso para o próximo nível: ${progresso}%`} />
              <Typography sx={{ fontSize: 17, mt: '3px' }}>{prox ? <>Faltam <b>{pontosFmt(faltam)} pontos</b> para <b>{titulo(prox)}</b></> : <>Você chegou ao nível mais alto!</>}</Typography>
            </Box>

            <Typography variant="sec" component="h2" sx={{ fontSize: 21, mt: 2, mb: '6px' }}>Seus níveis</Typography>
            {cat.niveis.map((n, i) => {
              const cur = i === idx, bloq = i > idx;
              return (
                <Box key={n.id} sx={{ display: 'flex', alignItems: 'center', gap: '10px', p: '6px 10px', borderRadius: '14px', fontSize: 18, mb: '4px', ...(cur && { bgcolor: c.laranjaClaro, border: `2.5px solid ${c.laranja}` }) }}>
                  <Art name={bloq ? `medalLocked_${n.id}` : `medal_${n.id}`} w={40} />
                  <Box sx={{ flex: 1, fontWeight: 700, lineHeight: 1.15, color: bloq ? c.cinza : undefined }}>{n.nome}</Box>
                  {cur ? <Box component="b" sx={{ color: c.laranjaTexto, fontSize: 16 }}>Você está aqui</Box>
                    : i < idx ? <Box sx={{ color: c.verde, fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: '6px' }}><Icon name="check" size={18} /> Feito</Box>
                    : <Box component="span" sx={{ color: c.cinza, fontSize: 16 }}>{faixa(n)}</Box>}
                </Box>
              );
            })}
          </Box>

          {/* Coluna 2: Conquistas, Contribuições e Configurações */}
          <Box sx={{ mt: { xs: 2, md: 0 } }}>
            <Typography variant="sec" component="h2" sx={{ fontSize: 21, mb: '6px' }}>Suas conquistas</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: c.azulClaro, p: 1.5, borderRadius: '16px' }}>
              {cat.conquistas.map((b) => {
                const tem = cat.usuario.conquistas.includes(b.id);
                return (
                  <ButtonBase key={b.id} onClick={() => setConquista(b)} aria-label={`${b.nome}: ${tem ? 'conquistada' : 'bloqueada'}`}
                    sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'center', textAlign: 'center', gap: '2px', fontSize: 15, fontWeight: 700, lineHeight: 1.1, width: 66, color: tem ? c.grafite : c.cinza, fontFamily: 'inherit', borderRadius: '10px', py: '2px' }}>
                    <Art name={tem ? `medal_${b.id}` : `medalLocked_${b.id}`} w={50} /><span>{b.nome}</span>
                  </ButtonBase>
                );
              })}
            </Box>

            <Typography variant="sec" component="h2" sx={{ fontSize: 21, mt: 2, mb: '6px' }}>Suas contribuições</Typography>
            {!e.atividades.length && (
              <Typography sx={{ fontSize: 15, color: c.cinza, fontWeight: 700, py: 1 }}>
                Você ainda não registrou joinhas, fotos ou comentários neste aparelho.
              </Typography>
            )}
            {e.atividades.map((a, i) => (
              <Box key={a.id} sx={{ display: 'flex', alignItems: 'center', gap: '10px', mt: i ? '6px' : '8px', borderTop: `1.5px solid ${c.borda}`, pt: '6px', fontSize: 17 }}>
                {a.tipo === 'joinha' ? <Box sx={{ width: 44, height: 33, borderRadius: '8px', bgcolor: c.verde, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Art name="thumbs" w={22} /></Box>
                  : a.tipo === 'reporte' ? <Box sx={{ width: 44, display: 'flex', justifyContent: 'center' }}><Art name="alert" w={30} /></Box>
                  : a.tipo === 'comentario' ? <Box sx={{ width: 44, display: 'flex', justifyContent: 'center', color: c.azulNoite }}><Icon name="chat" size={30} /></Box>
                  : <Art name="cameraTagSm" w={44} h={33} />}
                <Box sx={{ flex: 1 }}><b>{a.titulo}</b><Box sx={{ fontSize: 15, color: c.cinza }}>{a.quando} · {a.detalhe}</Box></Box>
                <Box component="b" sx={{ color: a.pendente ? c.cinza : c.verde, fontSize: 19 }}>{a.pendente ? `(+${a.pontos})` : `+${a.pontos}`}</Box>
              </Box>
            ))}

            <Box sx={{ mt: 2.5, pt: 2, borderTop: `2px solid ${c.borda}` }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', mb: '8px', flexWrap: 'wrap' }}>
                <Typography variant="sec" component="h2" sx={{ fontSize: 21 }}>
                  Ofertas ocultadas ({ocultasIds.length})
                </Typography>
                {ocultasIds.length > 0 && (
                  <Button
                    variant="outlined"
                    size="compact"
                    onClick={() => {
                      restaurarTodasOfertas();
                      avisar('Todas as ofertas foram restauradas.');
                    }}
                    sx={{ minHeight: 38, px: '12px', fontSize: 13.5 }}
                  >
                    Mostrar todas
                  </Button>
                )}
              </Box>
              {ocultasIds.length === 0 ? (
                <Typography sx={{ fontSize: 14.5, color: c.cinza, fontWeight: 700, py: 0.5 }}>
                  Nenhuma oferta ocultada. Deslize um card para a esquerda para esconder ofertas do feed.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {ocultasIds.map((id) => {
                    const o = oferta(id);
                    const m = o ? mercado(o.mercadoId) : undefined;
                    return (
                      <Box
                        key={id}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          p: '10px 12px',
                          borderRadius: '14px',
                          bgcolor: c.paper,
                          border: `1px solid ${c.borda}`,
                          boxShadow: sh.raised,
                        }}
                      >
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography sx={{ fontWeight: 800, fontSize: 15, color: c.navy }} noWrap>
                            {o ? o.nome : 'Oferta encerrada'}
                          </Typography>
                          <Typography sx={{ fontSize: 13, color: c.cinza }} noWrap>
                            {o
                              ? `${brl(o.preco)}${m ? ` · ${m.nomeCurto}` : ''}`
                              : 'Esta oferta não está mais no catálogo atual'}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          size="compact"
                          onClick={() => {
                            restaurarOferta(id);
                            avisar('Oferta restaurada.');
                          }}
                          sx={{ flex: 'none', minHeight: 38, px: '12px', fontSize: 13 }}
                        >
                          Restaurar
                        </Button>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>

            <Box sx={{ mt: 2.5, pt: 2, borderTop: `2px solid ${c.borda}` }}>
              <Typography sx={{ fontWeight: 700, mb: 1 }}>Conta e suporte</Typography>
              {user && (
                <>
                  <Button variant="outlined" size="compact" fullWidth onClick={() => setEditarPerfil(true)}>
                    Editar perfil
                  </Button>
                  {!perfilCadastroCompleto(user, perfil) && (
                    <Typography sx={{ fontSize: 13.5, color: c.laranjaTexto, mt: 0.75 }}>
                      Complete nome, e-mail e telefone para publicar em nome da loja ou solicitar verificação.
                    </Typography>
                  )}
                </>
              )}
              {user?.nivel === 'admin' && (
                <Button component={Link} to="/admin" variant="contained" size="compact" fullWidth sx={{ mt: 1 }}>
                  Painel de administração
                </Button>
              )}
              <Button component={Link} to="/fale-conosco" variant="outlined" size="compact" fullWidth sx={{ mt: 1 }}>
                Fale conosco e feedback
              </Button>
              <Button component={Link} to="/sou-lojista" variant="outlined" size="compact" fullWidth sx={{ mt: 1 }}>
                Sou lojista
              </Button>
              <Button component={Link} to="/sobre" variant="outlined" size="compact" fullWidth sx={{ mt: 1 }}>
                Sobre o app
              </Button>
              <Box sx={{ mt: 1 }}>
                <BotaoCompartilharApp />
              </Box>

              <Typography sx={{ fontWeight: 700, mb: 1, mt: 2 }}>Aplicativo no celular</Typography>
              <PwaInstalarPerfil />

              <Typography sx={{ fontWeight: 700, mt: 2, mb: 1 }}>Como mostrar seu título</Typography>
              <ToggleButtonGroup exclusive value={genero} onChange={(_, v) => v && setGenero(v)} sx={{ display: 'flex', bgcolor: c.azulClaro, borderRadius: '16px', p: '4px' }}>
                <ToggleButton value="f">Forma feminina</ToggleButton><ToggleButton value="m">Forma masculina</ToggleButton>
              </ToggleButtonGroup>

              {flags.postagemAnonima && (
                <Box sx={{ mt: 2 }}>
                  <Typography sx={{ fontWeight: 700, mb: 1 }}>Padrão ao publicar ofertas</Typography>
                  <ToggleButtonGroup
                    exclusive
                    value={padraoAnonimo ? 'anonimo' : 'perfil'}
                    onChange={(_, v) => {
                      if (!v) return;
                      const anonimo = v === 'anonimo';
                      set((s) => ({ ...s, postagemAnonimaPadrao: anonimo }));
                      avisar(anonimo ? 'Padrão atualizado: publicar como anônimo.' : 'Padrão atualizado: publicar com seu perfil.');
                    }}
                    sx={{ display: 'flex', bgcolor: c.azulClaro, borderRadius: '16px', p: '4px' }}
                  >
                    <ToggleButton value="perfil">Com meu perfil</ToggleButton>
                    <ToggleButton value="anonimo">Anônimo</ToggleButton>
                  </ToggleButtonGroup>
                  <Typography sx={{ fontSize: 13.5, color: c.cinza, mt: '6px', lineHeight: 1.35 }}>
                    Ofertas anônimas aparecem como “{NOME_ANONIMO}”. O ID do autor fica guardado para moderação e você pode alterar a opção ao publicar.
                  </Typography>
                </Box>
              )}
              <Typography sx={{ fontSize: 15, color: c.cinza, mt: 1.5 }}>Pontos, níveis e selos não valem dinheiro.</Typography>
              {user ? (
                <Button
                  variant="outlined"
                  size="compact"
                  fullWidth
                  sx={{ mt: 1 }}
                  onClick={() => { logout(); avisar('Você saiu da sua conta.'); }}
                >
                  Sair da conta
                </Button>
              ) : (
                <Button
                  size="compact"
                  fullWidth
                  sx={{ mt: 1 }}
                  onClick={() => openLoginModal({ reason: 'Entre para sincronizar seu perfil e publicar ofertas.' })}
                >
                  Entrar na conta
                </Button>
              )}
              <Button variant="outlined" size="compact" fullWidth sx={{ mt: 1 }} onClick={() => { if (confirm('Apagar os dados salvos neste aparelho e recomeçar do zero?')) resetar(); }}>Limpar dados deste aparelho</Button>
              <Typography sx={{ fontSize: 12.5, color: c.cinza, textAlign: 'center', mt: 2 }}>{rotuloBuild()}</Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      <EditarPerfilDialog
        open={editarPerfil}
        onClose={() => { setEditarPerfil(false); setSearchParams({}); }}
        modoCompletar={searchParams.get('completar') === '1'}
        onSalvo={aoSalvarPerfil}
      />

      <Dialog open={!!conquista} onClose={() => setConquista(null)}>
        {conquista && <>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Art name={`medal_${conquista.id}`} w={50} />{conquista.nome}</DialogTitle>
          <DialogContent><Typography>{cat.usuario.conquistas.includes(conquista.id) ? 'Conquistada! ' : 'Para ganhar: '}{conquista.regra}.</Typography></DialogContent>
          <DialogActions sx={{ p: 2 }}><Button size="compact" onClick={() => setConquista(null)}>Entendi</Button></DialogActions>
        </>}
      </Dialog>
    </Tela>
  );
}
