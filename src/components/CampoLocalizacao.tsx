import { Box, CircularProgress, InputAdornment, List, ListItemButton, Paper, TextField, Typography } from '@mui/material';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './ui';
import { buscarSugestoesLocal, type SugestaoLocal } from '../data/geocoding';
import type { Coords } from '../data/types';
import { c } from '../theme';

export interface SelecaoLocal {
  bairro: string;
  rotulo: string;
  cidade: string;
  coords: Coords;
}

type Props = {
  id?: string;
  value: string;
  onChange: (texto: string) => void;
  onSelect: (sel: SelecaoLocal) => void;
  placeholder?: string;
  error?: boolean;
  helperText?: string;
  autoComplete?: string;
};

export function CampoLocalizacao({
  id: idProp,
  value,
  onChange,
  onSelect,
  placeholder = 'Digite o bairro, endereço ou CEP',
  error,
  helperText,
  autoComplete = 'postal-code',
}: Props) {
  const reactId = useId();
  const id = idProp ?? `local-${reactId}`;
  const listId = `${id}-sugestoes`;
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [sugestoes, setSugestoes] = useState<SugestaoLocal[]>([]);
  const [ativo, setAtivo] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = value.trim();
    if (t.length < 2) {
      setSugestoes([]);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    const timer = window.setTimeout(() => {
      buscarSugestoesLocal(t)
        .then((s) => {
          setSugestoes(s);
          setAberto(s.length > 0);
          setAtivo(-1);
        })
        .finally(() => setCarregando(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    const onDoc = (ev: MouseEvent | TouchEvent) => {
      if (!wrapRef.current?.contains(ev.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
  }, []);

  const escolher = (s: SugestaoLocal) => {
    onChange(s.rotulo);
    onSelect({ bairro: s.rotulo, rotulo: s.rotulo, cidade: s.cidade, coords: s.coords });
    setAberto(false);
    setSugestoes([]);
  };

  return (
    <Box ref={wrapRef} sx={{ position: 'relative' }}>
      <TextField
        id={id}
        fullWidth
        value={value}
        onChange={(ev) => {
          onChange(ev.target.value);
          setAberto(true);
        }}
        onFocus={() => sugestoes.length > 0 && setAberto(true)}
        placeholder={placeholder}
        error={error}
        helperText={helperText || undefined}
        autoComplete={autoComplete}
        role="combobox"
        aria-expanded={aberto && sugestoes.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        onKeyDown={(ev) => {
          if (!aberto || !sugestoes.length) return;
          if (ev.key === 'ArrowDown') {
            ev.preventDefault();
            setAtivo((i) => (i + 1) % sugestoes.length);
          } else if (ev.key === 'ArrowUp') {
            ev.preventDefault();
            setAtivo((i) => (i <= 0 ? sugestoes.length - 1 : i - 1));
          } else if (ev.key === 'Enter' && ativo >= 0) {
            ev.preventDefault();
            escolher(sugestoes[ativo]);
          } else if (ev.key === 'Escape') {
            setAberto(false);
          }
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="search" size={24} color={c.cinza} />
              </InputAdornment>
            ),
            endAdornment: carregando ? (
              <InputAdornment position="end">
                <CircularProgress size={22} aria-label="Buscando endereços" />
              </InputAdornment>
            ) : undefined,
          },
          formHelperText: { sx: { fontSize: 16 } },
        }}
        sx={{ '& .MuiOutlinedInput-root': { height: 58 } }}
      />

      {aberto && sugestoes.length > 0 && (
        <Paper
          id={listId}
          role="listbox"
          elevation={4}
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '100%',
            mt: '4px',
            zIndex: 20,
            maxHeight: 280,
            overflowY: 'auto',
            borderRadius: '12px',
            border: `1.5px solid ${c.borda}`,
          }}
        >
          <List dense disablePadding>
            {sugestoes.map((s, idx) => (
              <ListItemButton
                key={s.id}
                role="option"
                aria-selected={ativo === idx}
                selected={ativo === idx}
                onClick={() => escolher(s)}
                sx={{ py: '10px', alignItems: 'flex-start', minHeight: 48 }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 16, lineHeight: 1.2 }}>{s.rotulo}</Typography>
                  {s.cidade && (
                    <Typography sx={{ fontSize: 14, color: c.cinza }}>{s.cidade}</Typography>
                  )}
                </Box>
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}