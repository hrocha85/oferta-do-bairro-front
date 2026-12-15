import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Link as MuiLink,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Voltar } from '../components/ui';
import { apiFormulariosAtiva } from '../data/api';
import {
  CIDADES_SO_LOJISTA,
  cnpjAtivoNaReceita,
  cnpjDigitosValidos,
  consultarCnpjBrasilApi,
  enderecoLinhaBrasilApi,
  enviarSouLojistaApi,
  formatarCnpj,
  IBGE_PADRAO_SO_LOJISTA,
  mailtoSouLojista,
  municipioPermitido,
  pedidoSouLojistaValido,
  somenteDigitosCnpj,
  cidadeIbgePorMunicipioNome,
  municipioIbgeBrasilApi,
  EMAIL_DESTINO_SO_LOJISTA,
  type CidadeSouLojistaIbge,
  type DadosBrasilApiCnpj,
  type PedidoSouLojista,
} from '../data/souLojista';
import { c } from '../theme';
import { CampoTelefone } from '../components/CampoTelefone';
import { erroTelefone, telefoneParaSalvar } from '../utils/telefone';

export default function SouLojista() {
  const [nomeLoja, setNomeLoja] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [cnpjErro, setCnpjErro] = useState('');
  const [nomeResponsavel, setNomeResponsavel] = useState('');
  const [telefone, setTelefone] = useState('');
  const [erroTel, setErroTel] = useState('');
  const [email, setEmail] = useState('');
  const [cidadeIbge, setCidadeIbge] = useState<CidadeSouLojistaIbge>(IBGE_PADRAO_SO_LOJISTA);
  const [endereco, setEndereco] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [brasilApi, setBrasilApi] = useState<DadosBrasilApiCnpj | null>(null);
  const [consultandoCnpj, setConsultandoCnpj] = useState(false);
  const [avisoCnpj, setAvisoCnpj] = useState<string | null>(null);
  const [avisoApi, setAvisoApi] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const montarPedido = (): PedidoSouLojista => ({
    nomeLoja,
    cnpj,
    nomeResponsavel,
    telefone: telefoneParaSalvar(telefone),
    email,
    cidadeIbge,
    endereco,
    mensagem: mensagem.trim() || undefined,
    brasilApi,
  });

  const onBlurCnpj = async () => {
    setCnpjErro('');
    setAvisoCnpj(null);
    setAvisoApi(null);
    const digits = somenteDigitosCnpj(cnpj);
    if (digits.length === 0) {
      setBrasilApi(null);
      return;
    }
    if (digits.length < 14) {
      setCnpjErro('Informe o CNPJ completo.');
      setBrasilApi(null);
      return;
    }
    if (!cnpjDigitosValidos(digits)) {
      setCnpjErro('CNPJ inválido. Confira os dígitos.');
      setBrasilApi(null);
      return;
    }

    setConsultandoCnpj(true);
    try {
      const dados = await consultarCnpjBrasilApi(digits);
      setBrasilApi(dados);

      if (!cnpjAtivoNaReceita(dados)) {
        setAvisoCnpj(
          `CNPJ com situação "${dados.descricao_situacao_cadastral ?? 'irregular'}". Você pode enviar o pedido mesmo assim; vamos analisar.`,
        );
      }
      if (!municipioPermitido(dados)) {
        setAvisoCnpj(
          (prev) =>
            `${prev ? `${prev} ` : ''}O município na Receita (${dados.municipio ?? '—'}) não é Santos nem São Vicente — no lançamento atendemos só essas cidades.`,
        );
      }

      if (!endereco.trim()) {
        const linha = enderecoLinhaBrasilApi(dados);
        if (linha) setEndereco(linha);
      }
      if (dados.municipio) {
        const ibgeApi = municipioIbgeBrasilApi(dados);
        const ibgeNome = cidadeIbgePorMunicipioNome(dados.municipio);
        const escolha = (ibgeApi && CIDADES_SO_LOJISTA.some((c) => c.ibge === ibgeApi)
          ? (ibgeApi as CidadeSouLojistaIbge)
          : ibgeNome) as CidadeSouLojistaIbge | null;
        if (escolha) setCidadeIbge(escolha);
      }
    } catch {
      setBrasilApi(null);
      setAvisoApi('Não conseguimos consultar a Receita agora. Preencha os dados manualmente — o envio não é bloqueado.');
    } finally {
      setConsultandoCnpj(false);
    }
  };

  const validarFormulario = (): boolean => {
    const erroNumero = erroTelefone(telefone);
    setErroTel(erroNumero);
    if (erroNumero) {
      setErroEnvio(erroNumero);
      return false;
    }
    if (!pedidoSouLojistaValido(montarPedido())) {
      setErroEnvio(erroNumero || 'Revise os campos obrigatórios: loja, CNPJ válido, responsável, telefone, e-mail, cidade e endereço.');
      return false;
    }
    if (!cnpjDigitosValidos(cnpj)) {
      setCnpjErro('CNPJ inválido.');
      return false;
    }
    setErroEnvio(null);
    return true;
  };

  const enviar = async () => {
    if (!validarFormulario()) return;
    const pedido = montarPedido();
    setEnviando(true);
    try {
      if (apiFormulariosAtiva) {
        await enviarSouLojistaApi(pedido);
        setConfirmado(true);
        return;
      }
      const mail = mailtoSouLojista(EMAIL_DESTINO_SO_LOJISTA, pedido);
      window.location.href = mail;
      setConfirmado(true);
    } catch {
      setErroEnvio('Não foi possível enviar agora. Tente novamente em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  if (confirmado) {
    return (
      <Tela aba={false}>
        <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
          <Voltar />
          <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
            Recebemos seu pedido
          </Typography>
          <Typography sx={{ fontSize: 17, lineHeight: 1.45, mt: 2 }}>
            Obrigado pelo interesse em publicar como <b>{nomeLoja.trim()}</b>. Nossa equipe vai analisar os dados e entrar em contato
            pelo WhatsApp ou e-mail informados.
          </Typography>
          {!apiFormulariosAtiva && (
            <Typography sx={{ fontSize: 15, color: c.cinza, mt: 2, lineHeight: 1.4 }}>
              Se o app de e-mail não abriu, envie manualmente para {EMAIL_DESTINO_SO_LOJISTA} com o assunto indicado no formulário.
            </Typography>
          )}
          <Button component={Link} to="/" fullWidth sx={{ mt: 3 }}>
            Voltar ao início
          </Button>
        </Box>
      </Tela>
    );
  }

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
        <Voltar />
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
          Sou lojista
        </Typography>
        <Typography sx={{ fontSize: 16, color: c.cinza, mt: '8px', lineHeight: 1.45 }}>
          Lojas que publicam ofertas <b>oficialmente</b> no app recebem o selo &quot;Loja verificada&quot; e pagam uma mensalidade,
          conforme os{' '}
          <MuiLink component={Link} to="/termos" sx={{ fontWeight: 800 }}>
            Termos de uso
          </MuiLink>
          . Depois de analisar seu pedido, nossa equipe entra em contato para os próximos passos.
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 2.5 }}>
          <TextField
            label="Nome da loja"
            value={nomeLoja}
            onChange={(ev) => setNomeLoja(ev.target.value)}
            required
            fullWidth
          />
          <TextField
            label="CNPJ"
            value={cnpj}
            onChange={(ev) => {
              setCnpj(formatarCnpj(ev.target.value));
              setCnpjErro('');
            }}
            onBlur={() => void onBlurCnpj()}
            required
            fullWidth
            error={!!cnpjErro}
            helperText={cnpjErro || 'Consultamos a Receita ao sair do campo'}
            slotProps={{
              htmlInput: { inputMode: 'numeric' },
              input: {
                endAdornment: consultandoCnpj ? <CircularProgress size={22} sx={{ mr: 1 }} /> : null,
              },
            }}
          />
          {brasilApi && (
            <Alert severity="info" sx={{ '& .MuiAlert-message': { fontSize: 15 } }}>
              <Typography sx={{ fontWeight: 700 }}>{brasilApi.razao_social}</Typography>
              {brasilApi.descricao_situacao_cadastral && (
                <Typography sx={{ fontSize: 14, mt: 0.25 }}>
                  Situação: {brasilApi.descricao_situacao_cadastral}
                </Typography>
              )}
            </Alert>
          )}
          {avisoCnpj && <Alert severity="warning">{avisoCnpj}</Alert>}
          {avisoApi && <Alert severity="info">{avisoApi}</Alert>}

          <TextField
            label="Nome do responsável"
            value={nomeResponsavel}
            onChange={(ev) => setNomeResponsavel(ev.target.value)}
            required
            fullWidth
          />
          <CampoTelefone
            label="WhatsApp / telefone"
            value={telefone}
            onValueChange={(v) => {
              setTelefone(v);
              setErroTel('');
            }}
            onBlur={() => setErroTel(telefone ? erroTelefone(telefone) : '')}
            error={!!erroTel}
            helperText={erroTel || undefined}
            required
            fullWidth
          />
          <TextField
            label="E-mail"
            type="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            required
            fullWidth
          />
          <TextField
            select
            label="Cidade"
            value={cidadeIbge}
            onChange={(ev) => setCidadeIbge(ev.target.value as CidadeSouLojistaIbge)}
            required
            fullWidth
          >
            {CIDADES_SO_LOJISTA.map((cidade) => (
              <MenuItem key={cidade.ibge} value={cidade.ibge}>
                {cidade.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Endereço"
            value={endereco}
            onChange={(ev) => setEndereco(ev.target.value)}
            required
            fullWidth
            multiline
            minRows={2}
          />
          <TextField
            label="Mensagem (opcional)"
            value={mensagem}
            onChange={(ev) => setMensagem(ev.target.value)}
            fullWidth
            multiline
            minRows={3}
            placeholder="Conte sobre sua loja ou dúvidas..."
          />

          {erroEnvio && <Alert severity="error">{erroEnvio}</Alert>}

          <Button fullWidth disabled={enviando || consultandoCnpj} onClick={() => void enviar()}>
            {apiFormulariosAtiva ? 'Enviar pedido' : 'Enviar por e-mail'}
          </Button>
          {!apiFormulariosAtiva && (
            <Typography sx={{ fontSize: 13, color: c.cinza, lineHeight: 1.35 }}>
              Sem API ativa, o envio abre seu e-mail para {EMAIL_DESTINO_SO_LOJISTA} com assunto &quot;Sou lojista: [nome da
              loja]&quot; e os dados do formulário (incluindo Receita Federal, quando disponível).
            </Typography>
          )}
        </Box>
      </Box>
    </Tela>
  );
}