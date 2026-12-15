import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { camposCadastroIncompletos, normalizarPerfilComplementar, perfilCadastroCompleto } from '../data/perfilComplementar';
import { useApp } from '../data/store';
import type { RelacaoComLoja } from '../data/types';
import { c } from '../theme';
import { CampoTelefone } from './CampoTelefone';
import { erroTelefone, formatarTelefone, telefoneParaSalvar } from '../utils/telefone';

async function reduzirFotoPerfil(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = err;
      i.src = url;
    });
    const k = Math.min(1, 256 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function EditarPerfilDialog({
  open,
  onClose,
  modoCompletar,
  onSalvo,
}: {
  open: boolean;
  onClose: () => void;
  modoCompletar?: boolean;
  onSalvo?: () => void;
}) {
  const { user, updateUser, openLoginModal } = useAuth();
  const { e, set, avisar } = useApp();
  const base = normalizarPerfilComplementar(e.perfilComplementar);
  const [nome, setNome] = useState(user?.nome ?? '');
  const [telefone, setTelefone] = useState(formatarTelefone(base.telefone));
  const [erroTel, setErroTel] = useState('');
  const [bairro, setBairro] = useState(base.bairroPerfil ?? e.bairro ?? '');
  const [dataNasc, setDataNasc] = useState(base.dataNascimento ?? '');
  const [relacao, setRelacao] = useState<RelacaoComLoja | ''>(base.relacaoComLoja ?? '');

  useEffect(() => {
    if (!open) return;
    setNome(user?.nome ?? '');
    const p = normalizarPerfilComplementar(e.perfilComplementar);
    setTelefone(formatarTelefone(p.telefone));
    setErroTel('');
    setBairro(p.bairroPerfil ?? e.bairro ?? '');
    setDataNasc(p.dataNascimento ?? '');
    setRelacao(p.relacaoComLoja ?? '');
  }, [open, user, e.perfilComplementar, e.bairro]);

  const salvar = () => {
    if (!user) {
      openLoginModal({ reason: 'Entre para salvar seu perfil.' });
      return;
    }
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length < 2) {
      avisar('Informe seu nome.');
      return;
    }
    const erroNumero = erroTelefone(telefone);
    if (erroNumero) {
      setErroTel(erroNumero);
      avisar(erroNumero);
      return;
    }
    const fotoAtual = normalizarPerfilComplementar(e.perfilComplementar).fotoPerfil;
    updateUser({ nome: nomeLimpo, foto: fotoAtual ?? user.foto });
    set((s) => ({
      ...s,
      bairro: bairro.trim() || s.bairro,
      perfilComplementar: {
        ...normalizarPerfilComplementar(s.perfilComplementar),
        telefone: telefoneParaSalvar(telefone),
        bairroPerfil: bairro.trim() || undefined,
        dataNascimento: dataNasc || undefined,
        relacaoComLoja: relacao || '',
      },
    }));
    avisar('Perfil atualizado.');
    onSalvo?.();
    onClose();
  };

  const incompleto = !perfilCadastroCompleto(user, { ...base, telefone });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{modoCompletar ? 'Complete seu cadastro' : 'Editar perfil'}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: '8px !important' }}>
        {modoCompletar && incompleto && (
          <Typography sx={{ fontSize: 15, lineHeight: 1.35, color: c.azulNoite, bgcolor: c.azulClaro, p: '10px', borderRadius: '12px' }}>
            Para continuar, precisamos de: {camposCadastroIncompletos(user, { ...base, telefone }).join(', ')}.
          </Typography>
        )}
        {!user && (
          <Typography sx={{ fontSize: 15, color: c.cinza }}>Entre na sua conta para editar o perfil.</Typography>
        )}
        <TextField label="Nome" value={nome} onChange={(ev) => setNome(ev.target.value)} required fullWidth disabled={!user} />
        <TextField label="E-mail" value={user?.email ?? ''} disabled fullWidth />
        <CampoTelefone
          label="Telefone / WhatsApp"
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
          disabled={!user}
        />
        <Typography sx={{ fontWeight: 800, fontSize: 14, color: c.cinza, mt: 0.5 }}>Opcional</Typography>
        <TextField label="Bairro" value={bairro} onChange={(ev) => setBairro(ev.target.value)} fullWidth disabled={!user} />
        <TextField
          label="Data de nascimento"
          type="date"
          value={dataNasc}
          onChange={(ev) => setDataNasc(ev.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          fullWidth
          disabled={!user}
        />
        <TextField select label="Relação usual com lojas" value={relacao} onChange={(ev) => setRelacao(ev.target.value as RelacaoComLoja | '')} fullWidth disabled={!user}>
          <MenuItem value="">Prefiro não informar</MenuItem>
          <MenuItem value="cliente">Cliente / vizinho</MenuItem>
          <MenuItem value="funcionario">Funcionário(a) de loja</MenuItem>
          <MenuItem value="dono">Dono(a) / responsável</MenuItem>
        </TextField>
        <Box>
          <Button variant="outlined" size="compact" component="label" disabled={!user}>
            Escolher foto de perfil
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (ev) => {
                const f = ev.target.files?.[0];
                if (!f) return;
                try {
                  const dataUrl = await reduzirFotoPerfil(f);
                  set((s) => ({
                    ...s,
                    perfilComplementar: { ...normalizarPerfilComplementar(s.perfilComplementar), fotoPerfil: dataUrl },
                  }));
                  updateUser({ foto: dataUrl });
                  avisar('Foto atualizada.');
                } catch {
                  avisar('Não foi possível usar essa imagem.');
                }
              }}
            />
          </Button>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button variant="outlined" size="compact" onClick={onClose}>Cancelar</Button>
        <Button size="compact" onClick={salvar} disabled={!user}>Salvar</Button>
      </DialogActions>
    </Dialog>
  );
}