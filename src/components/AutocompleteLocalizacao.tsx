import {
  Box,
  CircularProgress,
  InputAdornment,
  List,
  ListItemButton,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { useFeatureFlags } from '../config/useFeatureFlag';
import {
  buscarEnderecos,
  filtrarSugestoesCidadesAtivas,
  formatarSugestao,
  localizacaoDaSugestao,
  type LocalizacaoResolvida,
} from '../data/geocodificacao';
import { c, fonts, sh } from '../theme';
import { Icon } from './ui';

export interface AutocompleteLocalizacaoProps {
  id?: string;
  value: string;
  onChange: (texto: string) => void;
  onSelect: (loc: LocalizacaoResolvida) => void;
  error?: boolean;
  helperText?: string;
  placeholder?: string;
}

const DEBOUNCE_MS = 400;

export function AutocompleteLocalizacao({
  id = 'bairro',
  value,
  onChange,
  onSelect,
  error,
  helperText,
  placeholder = 'Digite o bairro ou o CEP',
}: AutocompleteLocalizacaoProps) {
  const flags = useFeatureFlags();
  const listId = useId();
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [sugestoes, setSugestoes] = useState<LocalizacaoResolvida[]>([]);
  const [rotulos, setRotulos] = useState<string[]>([]);
  const [idx, setIdx] = useState(-1);
  const [vazio, setVazio] = useState(false);

  const fechar = useCallback(() => {
    setAberto(false);
    setIdx(-1);
  }, []);

  const buscar = useCallback(
    (termo: string) => {
      abortRef.current?.abort();
      if (termo.trim().length < 3) {
        setSugestoes([]);
        setRotulos([]);
        setVazio(false);
        setCarregando(false);
        setAberto(false);
        return;
      }
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setCarregando(true);
      setAberto(true);
      buscarEnderecos(termo, ctrl.signal)
        .then((raw) => {
          if (ctrl.signal.aborted) return;
          const filtrados = filtrarSugestoesCidadesAtivas(raw, flags);
          const locs: LocalizacaoResolvida[] = [];
          const labels: string[] = [];
          for (const item of filtrados) {
            const loc = localizacaoDaSugestao(item);
            if (loc) {
              locs.push(loc);
              labels.push(formatarSugestao(item));
            }
          }
          setSugestoes(locs);
          setRotulos(labels);
          setVazio(locs.length === 0);
          setIdx(locs.length ? 0 : -1);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) {
            setSugestoes([]);
            setRotulos([]);
            setVazio(false);
          }
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setCarregando(false);
        });
    },
    [flags],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const escolher = (loc: LocalizacaoResolvida) => {
    onChange(loc.rotulo);
    onSelect(loc);
    fechar();
    setSugestoes([]);
    setRotulos([]);
    setVazio(false);
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (!aberto || (!sugestoes.length && !vazio)) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (sugestoes.length) setIdx((i) => (i + 1) % sugestoes.length);
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (sugestoes.length) setIdx((i) => (i <= 0 ? sugestoes.length - 1 : i - 1));
    } else if (ev.key === 'Enter' && idx >= 0 && sugestoes[idx]) {
      ev.preventDefault();
      escolher(sugestoes[idx]);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      fechar();
    }
  };

  return (
    <Box sx={{ position: 'relative' }}>
      <TextField
        id={id}
        fullWidth
        value={value}
        onChange={(ev) => {
          const t = ev.target.value;
          onChange(t);
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => buscar(t), DEBOUNCE_MS);
        }}
        onFocus={() => {
          if (value.trim().length >= 3 && (sugestoes.length || vazio)) setAberto(true);
        }}
        onBlur={() => setTimeout(fechar, 180)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        error={error}
        helperText={helperText}
        autoComplete="off"
        role="combobox"
        aria-expanded={aberto}
        aria-controls={listId}
        aria-activedescendant={idx >= 0 ? `${listId}-opt-${idx}` : undefined}
        aria-autocomplete="list"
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
      {aberto && (carregando || sugestoes.length > 0 || vazio) && (
        <Paper
          elevation={0}
          sx={{
            position: 'absolute',
            zIndex: 10,
            left: 0,
            right: 0,
            mt: '4px',
            maxHeight: 280,
            overflow: 'auto',
            border: `1.5px solid ${c.borda}`,
            borderRadius: '14px',
            boxShadow: sh.float,
            bgcolor: c.branco,
          }}
        >
          <List id={listId} role="listbox" aria-label="Sugestões de endereço" dense disablePadding>
            {vazio && !carregando && (
              <Typography sx={{ px: 2, py: 1.5, fontSize: 15, color: c.cinza, fontFamily: fonts.body }}>
                Nenhum endereço em Santos ou São Vicente
              </Typography>
            )}
            {rotulos.map((rotulo, i) => (
              <ListItemButton
                key={`${rotulo}-${i}`}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={i === idx}
                selected={i === idx}
                onMouseDown={(ev) => ev.preventDefault()}
                onClick={() => escolher(sugestoes[i])}
                sx={{
                  fontFamily: fonts.body,
                  fontSize: 15,
                  color: c.grafite,
                  py: 1.25,
                  borderBottom: i < rotulos.length - 1 ? `1px solid ${c.paper2}` : 'none',
                  '&.Mui-selected': { bgcolor: c.laranjaClaro },
                  '&.Mui-selected:hover': { bgcolor: c.laranjaClaro },
                }}
              >
                {rotulo}
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}