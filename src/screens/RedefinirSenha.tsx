import { Alert, Box, Button, ButtonBase, CircularProgress, TextField, Typography } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { ErroConta, erroDeSenha, paraAuthUser, redefinirSenhaApi } from '../data/contaApi';
import { useApp } from '../data/store';
import { c } from '../theme';

/** Tela do link "Esqueci minha senha": `/redefinir-senha?token=...`. Define a senha nova e já entra na conta. */
export default function RedefinirSenha() {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const nav = useNavigate();
  const { loginWithUser } = useAuth();
  const { avisar } = useApp();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [ver, setVer] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const erroSenha = erroDeSenha(senha);
  const erroConfirmacao = confirmacao !== senha ? 'As senhas não são iguais.' : '';

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setTocado(true);
    if (carregando || erroSenha || erroConfirmacao) return;
    setCarregando(true);
    setErro('');
    try {
      const r = await redefinirSenhaApi(token, senha);
      loginWithUser(paraAuthUser(r));
      avisar('Senha nova salva. Você já está na sua conta.');
      nav('/', { replace: true });
    } catch (e) {
      setErro(e instanceof ErroConta ? e.message : 'Não foi possível salvar a senha. Tente de novo.');
      setCarregando(false);
    }
  };

  const botaoVer = (
    <ButtonBase onClick={() => setVer((v) => !v)} disabled={carregando} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={ver}
      sx={{ minHeight: 44, px: 1, borderRadius: '10px', fontSize: 13.5, fontWeight: 800, color: c.navy, textDecoration: 'underline', textUnderlineOffset: '3px' }}>
      {ver ? 'Ocultar' : 'Mostrar'}
    </ButtonBase>
  );

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 520, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 3, pb: 5 }}>
        <Typography variant="h2" component="h1" sx={{ fontSize: 28 }}>Criar nova senha</Typography>
        {!token ? (
          <>
            <Alert severity="error" sx={{ mt: 2, borderRadius: '14px', fontSize: 15 }}>Link incompleto. Abra o link direto do e-mail.</Alert>
            <Button component={Link} to="/" size="compact" sx={{ mt: 2 }}>Ir para o início</Button>
          </>
        ) : (
          <Box component="form" onSubmit={(ev) => void enviar(ev)} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 2 }}>
            <Typography sx={{ color: c.cinza, fontSize: 15 }}>
              Escolha uma senha nova. Ao salvar, você entra na conta e as outras sessões abertas são encerradas.
            </Typography>
            <TextField
              label="Senha nova"
              type={ver ? 'text' : 'password'}
              value={senha}
              onChange={(ev) => { setSenha(ev.target.value); setErro(''); }}
              onBlur={() => setTocado(true)}
              required fullWidth autoFocus disabled={carregando}
              error={tocado && !!erroSenha}
              helperText={(tocado && erroSenha) || 'Pelo menos 8 caracteres.'}
              slotProps={{ htmlInput: { autoComplete: 'new-password', maxLength: 128 }, input: { endAdornment: botaoVer } }}
            />
            <TextField
              label="Repita a senha nova"
              type={ver ? 'text' : 'password'}
              value={confirmacao}
              onChange={(ev) => { setConfirmacao(ev.target.value); setErro(''); }}
              required fullWidth disabled={carregando}
              error={tocado && !!erroConfirmacao}
              helperText={(tocado && erroConfirmacao) || undefined}
              slotProps={{ htmlInput: { autoComplete: 'new-password', maxLength: 128 } }}
            />
            {erro && <Alert severity="error" role="alert" sx={{ borderRadius: '14px', fontSize: 14 }}>{erro}</Alert>}
            <Button type="submit" size="compact" disabled={carregando}>
              {carregando ? <CircularProgress size={20} color="inherit" aria-label="Salvando" /> : 'Salvar senha'}
            </Button>
            {erro && (
              <Typography sx={{ fontSize: 14, color: c.cinza }}>
                Link vencido ou já usado? Peça outro em <b>Entrar com e-mail → Esqueci minha senha</b>.
              </Typography>
            )}
          </Box>
        )}
      </Box>
    </Tela>
  );
}
