import { Box, Button, MenuItem, Rating, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { Voltar } from '../components/ui';
import { CONTATO_EMAIL, CONTATO_WHATSAPP } from '../config/appInfo';
import { normalizarPerfilComplementar } from '../data/perfilComplementar';
import {
  ROTULO_TIPO_CONTATO,
  assuntoEmailContato,
  enviarContatoApi,
  linkWhatsAppContato,
  mailtoContato,
  type TipoContato,
} from '../data/contatoFeedback';
import { apiFormulariosAtiva } from '../data/api';
import { useApp } from '../data/store';
import { c } from '../theme';
import { CampoTelefone } from '../components/CampoTelefone';
import { erroTelefone, formatarTelefone, telefoneParaSalvar } from '../utils/telefone';

const TIPOS = Object.keys(ROTULO_TIPO_CONTATO) as TipoContato[];

export default function FaleConosco() {
  const { user } = useAuth();
  const { e, avisar } = useApp();
  const [params] = useSearchParams();
  const perfil = normalizarPerfilComplementar(e.perfilComplementar);
  const tipoParam = params.get('tipo') as TipoContato | null;
  const tipoInicial: TipoContato = tipoParam && TIPOS.includes(tipoParam) ? tipoParam : 'duvida';
  const [tipo, setTipo] = useState<TipoContato>(tipoInicial);
  const [assunto, setAssunto] = useState(params.get('assunto') ?? '');
  const [mensagem, setMensagem] = useState('');
  const [nota, setNota] = useState<number | null>(null);
  const [nome, setNome] = useState(user?.nome ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [telefone, setTelefone] = useState(formatarTelefone(perfil.telefone));
  const [erroTel, setErroTel] = useState('');
  const [enviando, setEnviando] = useState(false);

  const payload = () => ({
    tipo,
    assunto: assunto.trim() || undefined,
    mensagem,
    nota: nota ?? undefined,
    nome: nome.trim() || undefined,
    email: email.trim() || undefined,
    telefone: telefoneParaSalvar(telefone) || undefined,
  });

  const validar = () => {
    if (mensagem.trim().length < 10) {
      avisar('Escreva uma mensagem com pelo menos 10 caracteres.');
      return false;
    }
    const erroNumero = erroTelefone(telefone, false);
    if (erroNumero) {
      setErroTel(erroNumero);
      avisar(erroNumero);
      return false;
    }
    return true;
  };

  const enviar = async () => {
    if (!validar()) return;
    const p = payload();
    setEnviando(true);
    try {
      if (apiFormulariosAtiva) {
        await enviarContatoApi(p);
        avisar('Mensagem enviada! Obrigado pelo contato.');
        setMensagem('');
        setNota(null);
        return;
      }
      const mail = mailtoContato(CONTATO_EMAIL, p);
      window.location.href = mail;
      avisar('Abrimos seu app de e-mail com a mensagem pronta.');
    } catch {
      avisar('Não foi possível enviar agora. Tente o e-mail ou WhatsApp.');
    } finally {
      setEnviando(false);
    }
  };

  const whatsapp = () => {
    if (!validar() || !CONTATO_WHATSAPP) return;
    window.open(linkWhatsAppContato(CONTATO_WHATSAPP, payload()), '_blank', 'noopener,noreferrer');
  };

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 2, pb: 5 }}>
        <Voltar />
        <Typography variant="h2" component="h1" sx={{ fontSize: 28, mt: 1 }}>
          Fale conosco e feedback
        </Typography>
        <Typography sx={{ fontSize: 16, color: c.cinza, mt: '6px', lineHeight: 1.35 }}>
          Dúvidas, sugestões ou problemas — sua mensagem ajuda a melhorar o app para Santos e São Vicente.
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 2 }}>
          <TextField select label="Tipo" value={tipo} onChange={(ev) => setTipo(ev.target.value as TipoContato)} fullWidth>
            {TIPOS.map((t) => (
              <MenuItem key={t} value={t}>{ROTULO_TIPO_CONTATO[t]}</MenuItem>
            ))}
          </TextField>
          <TextField
            label="Assunto (opcional)"
            value={assunto}
            onChange={(ev) => setAssunto(ev.target.value)}
            placeholder="Ex.: Remoção de logo, sugestão de loja..."
            fullWidth
          />
          <TextField
            label="Mensagem"
            value={mensagem}
            onChange={(ev) => setMensagem(ev.target.value)}
            multiline
            minRows={4}
            placeholder="Conte o que aconteceu ou sua ideia..."
            fullWidth
            required
          />
          <Box>
            <Typography sx={{ fontSize: 15, fontWeight: 700, mb: 0.5 }}>Nota (opcional)</Typography>
            <Rating value={nota} onChange={(_, v) => setNota(v)} max={5} />
          </Box>
          <Typography sx={{ fontWeight: 800, fontSize: 14, color: c.cinza }}>Contato (pré-preenchido se você estiver logado)</Typography>
          <TextField label="Nome" value={nome} onChange={(ev) => setNome(ev.target.value)} fullWidth />
          <TextField label="E-mail" type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} fullWidth />
          <CampoTelefone
            label="Telefone / WhatsApp"
            value={telefone}
            onValueChange={(v) => {
              setTelefone(v);
              setErroTel('');
            }}
            onBlur={() => setErroTel(erroTelefone(telefone, false))}
            error={!!erroTel}
            helperText={erroTel || undefined}
            fullWidth
          />
          <Button fullWidth disabled={enviando} onClick={enviar}>
            {apiFormulariosAtiva ? 'Enviar mensagem' : 'Enviar por e-mail'}
          </Button>
          {CONTATO_WHATSAPP ? (
            <Button fullWidth variant="outlined" onClick={whatsapp}>
              Falar no WhatsApp
            </Button>
          ) : null}
          {!apiFormulariosAtiva && (
            <Typography sx={{ fontSize: 13, color: c.cinza, lineHeight: 1.35 }}>
              Sem API ativa, o envio abre seu e-mail para {CONTATO_EMAIL} com assunto &quot;{assuntoEmailContato({ tipo, assunto })}&quot; e dados do app.
            </Typography>
          )}
        </Box>
      </Box>
    </Tela>
  );
}