import { Alert, Box, Button, ButtonBase, CircularProgress, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/AuthContext';
import { cadastrarApi, emailValido, entrarComEmailApi, ErroConta, erroDeSenha, esqueciSenhaApi, paraAuthUser } from '../data/contaApi';
import { c } from '../theme';

type Modo = 'entrar' | 'cadastro' | 'esqueci';

export interface SucessoEmail {
  user: AuthUser;
  /** conta recém-criada (o e-mail de confirmação foi, ou não, enviado) */
  novo: boolean;
  emailEnviado?: boolean;
}

function CampoSenha({
  label, value, onChange, novo, erro, onBlur, disabled, autoFocus,
}: {
  label: string; value: string; onChange: (v: string) => void; novo?: boolean; erro?: string; onBlur?: () => void; disabled?: boolean; autoFocus?: boolean;
}) {
  const [ver, setVer] = useState(false);
  return (
    <TextField
      label={label}
      type={ver ? 'text' : 'password'}
      value={value}
      onChange={(ev) => onChange(ev.target.value)}
      onBlur={onBlur}
      required
      fullWidth
      disabled={disabled}
      autoFocus={autoFocus}
      error={!!erro}
      helperText={erro || (novo ? 'Pelo menos 8 caracteres.' : undefined)}
      slotProps={{
        htmlInput: { autoComplete: novo ? 'new-password' : 'current-password', maxLength: 128 },
        input: {
          endAdornment: (
            <ButtonBase
              onClick={() => setVer((v) => !v)}
              disabled={disabled}
              aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={ver}
              sx={{ minHeight: 44, px: 1, borderRadius: '10px', fontSize: 13.5, fontWeight: 800, color: c.navy, textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              {ver ? 'Ocultar' : 'Mostrar'}
            </ButtonBase>
          ),
        },
      }}
    />
  );
}

function Enviar({ carregando, children }: { carregando: boolean; children: string }) {
  return (
    <Button type="submit" fullWidth size="compact" disabled={carregando} sx={{ mt: 0.5 }}>
      {carregando ? <CircularProgress size={20} color="inherit" aria-label="Enviando" /> : children}
    </Button>
  );
}

/** Entrar / Criar conta / Esqueci minha senha, com e-mail e senha (API `/api/auth/*`). */
export function LoginEmailForm({ onSucesso, modoInicial = 'entrar' }: { onSucesso: (s: SucessoEmail) => void; modoInicial?: Modo }) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [tocado, setTocado] = useState<{ nome?: boolean; email?: boolean; senha?: boolean }>({});
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [linkEnviado, setLinkEnviado] = useState(false);

  const erroNome = nome.trim().length < 2 ? 'Digite seu nome.' : '';
  const erroEmail = !email.trim() ? 'Digite seu e-mail.' : emailValido(email) ? '' : 'Digite um e-mail válido.';
  const erroSenhaCadastro = erroDeSenha(senha);
  const erroSenhaEntrar = senha ? '' : 'Digite sua senha.';

  const mudarModo = (m: Modo) => {
    setModo(m);
    setErro('');
    setTocado({});
    setLinkEnviado(false);
    setSenha('');
  };

  const executar = async (fn: () => Promise<void>) => {
    setCarregando(true);
    setErro('');
    try {
      await fn();
    } catch (e) {
      setErro(e instanceof ErroConta ? e.message : 'Não foi possível concluir. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  };

  const enviar = (ev: FormEvent) => {
    ev.preventDefault();
    if (carregando) return;
    if (modo === 'cadastro') {
      setTocado({ nome: true, email: true, senha: true });
      if (erroNome || erroEmail || erroSenhaCadastro) return;
      void executar(async () => {
        const r = await cadastrarApi({ nome, email, senha });
        onSucesso({ user: paraAuthUser(r, nome), novo: true, emailEnviado: r.emailEnviado });
      });
    } else if (modo === 'entrar') {
      setTocado({ email: true, senha: true });
      if (erroEmail || erroSenhaEntrar) return;
      void executar(async () => {
        const r = await entrarComEmailApi({ email, senha });
        onSucesso({ user: paraAuthUser(r), novo: false });
      });
    } else {
      setTocado({ email: true });
      if (erroEmail) return;
      void executar(async () => {
        await esqueciSenhaApi(email);
        setLinkEnviado(true);
      });
    }
  };

  const tocar = (k: 'nome' | 'email' | 'senha') => () => setTocado((t) => ({ ...t, [k]: true }));
  const campoEmail = (
    <TextField
      label="Seu e-mail"
      type="email"
      value={email}
      onChange={(ev) => { setEmail(ev.target.value); setErro(''); }}
      onBlur={tocar('email')}
      placeholder="voce@exemplo.com"
      required
      fullWidth
      disabled={carregando}
      error={!!tocado.email && !!erroEmail}
      helperText={(tocado.email && erroEmail) || undefined}
      slotProps={{ htmlInput: { autoComplete: 'email', inputMode: 'email', autoCapitalize: 'none', maxLength: 255 } }}
    />
  );

  if (modo === 'esqueci') {
    return (
      <Box component="form" onSubmit={enviar} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, textAlign: 'left' }}>
        <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.navy }}>Esqueci minha senha</Typography>
        <Typography sx={{ fontSize: 13.5, color: '#4a5570', fontWeight: 700 }}>
          Digite o e-mail da conta. Enviamos um link para criar uma senha nova. Serve também para quem entrou só com o Google e quer criar uma senha.
        </Typography>
        {linkEnviado ? (
          <Alert severity="success" sx={{ borderRadius: '14px', fontSize: 13.5 }}>
            Se este e-mail tiver conta, enviamos o link. Ele vale por 1 hora; veja também a caixa de spam.
          </Alert>
        ) : (
          <>
            {campoEmail}
            {erro && <Alert severity="error" role="alert" sx={{ borderRadius: '14px', fontSize: 13.5 }}>{erro}</Alert>}
            <Enviar carregando={carregando}>Enviar link</Enviar>
          </>
        )}
        <Button variant="text" size="compact" onClick={() => mudarModo('entrar')} disabled={carregando} sx={{ fontSize: 14 }}>
          Voltar para entrar
        </Button>
      </Box>
    );
  }

  const cadastro = modo === 'cadastro';
  return (
    <Box component="form" onSubmit={enviar} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, textAlign: 'left' }}>
      <Tabs
        value={modo}
        onChange={(_, v: Modo) => mudarModo(v)}
        variant="fullWidth"
        aria-label="Entrar ou criar conta"
        sx={{ minHeight: 44, mb: 0.5, '& .MuiTab-root': { minHeight: 44, fontWeight: 800, fontSize: 15, textTransform: 'none', color: c.navy } }}
      >
        <Tab value="entrar" label="Entrar" disabled={carregando} />
        <Tab value="cadastro" label="Criar conta" disabled={carregando} />
      </Tabs>

      {cadastro && (
        <TextField
          label="Seu nome"
          value={nome}
          onChange={(ev) => { setNome(ev.target.value); setErro(''); }}
          onBlur={tocar('nome')}
          placeholder="Como os vizinhos te chamam"
          required
          fullWidth
          disabled={carregando}
          error={!!tocado.nome && !!erroNome}
          helperText={(tocado.nome && erroNome) || undefined}
          slotProps={{ htmlInput: { autoComplete: 'name', maxLength: 120 } }}
        />
      )}
      {campoEmail}
      <CampoSenha
        label={cadastro ? 'Crie uma senha' : 'Sua senha'}
        value={senha}
        onChange={(v) => { setSenha(v); setErro(''); }}
        onBlur={tocar('senha')}
        novo={cadastro}
        disabled={carregando}
        erro={tocado.senha ? (cadastro ? erroSenhaCadastro : erroSenhaEntrar) : ''}
      />

      {erro && (
        <Alert severity="error" role="alert" sx={{ borderRadius: '14px', fontSize: 13.5, alignItems: 'center' }}>
          {erro}
        </Alert>
      )}

      <Enviar carregando={carregando}>{cadastro ? 'Criar conta' : 'Entrar'}</Enviar>

      {!cadastro && (
        <Button variant="text" size="compact" onClick={() => mudarModo('esqueci')} disabled={carregando} sx={{ fontSize: 14 }}>
          Esqueci minha senha
        </Button>
      )}
    </Box>
  );
}
