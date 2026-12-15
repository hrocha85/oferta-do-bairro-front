import { TextField, type TextFieldProps } from '@mui/material';
import type { FormEvent } from 'react';
import { useLayoutEffect, useRef, type ChangeEvent } from 'react';
import { aplicarEdicaoTelefone, formatarTelefone } from '../utils/telefone';

type Props = Omit<TextFieldProps, 'value' | 'onChange' | 'type'> & {
  /** Valor atual (formatado ou só dígitos; é exibido formatado). */
  value: string;
  /** Recebe o valor já formatado. Para salvar, use telefoneParaSalvar(). */
  onValueChange: (valorFormatado: string) => void;
};

/**
 * Campo de telefone/WhatsApp com máscara brasileira dinâmica:
 * (13) 9999-9999 para fixo e (13) 99999-9999 para celular.
 */
export function CampoTelefone({ value, onValueChange, slotProps, placeholder, ...rest }: Props) {
  const ref = useRef<HTMLInputElement | null>(null);
  const cursorPendente = useRef<number | null>(null);
  const tipoEdicao = useRef<string | undefined>(undefined);
  const exibido = formatarTelefone(value);

  useLayoutEffect(() => {
    const pos = cursorPendente.current;
    const el = ref.current;
    if (pos == null || !el) return;
    cursorPendente.current = null;
    if (document.activeElement === el) {
      try {
        el.setSelectionRange(pos, pos);
      } catch {
        /* alguns navegadores não permitem em certos tipos */
      }
    }
  });

  const aoMudar = (ev: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const el = ev.target as HTMLInputElement;
    const nativo = ev.nativeEvent as InputEvent;
    const r = aplicarEdicaoTelefone({
      anterior: exibido,
      novo: el.value,
      cursor: el.selectionStart ?? el.value.length,
      inputType: tipoEdicao.current ?? nativo?.inputType,
    });
    tipoEdicao.current = undefined;
    // Mantém o DOM coerente mesmo quando o valor formatado não muda (ex.: digitou letra).
    if (el.value !== r.valor) el.value = r.valor;
    if (r.valor === exibido) {
      try {
        el.setSelectionRange(r.cursor, r.cursor);
      } catch {
        /* ignora */
      }
    } else {
      cursorPendente.current = r.cursor;
    }
    onValueChange(r.valor);
  };

  const htmlInputExtra = (slotProps?.htmlInput ?? {}) as Record<string, unknown>;

  return (
    <TextField
      {...rest}
      type="tel"
      value={exibido}
      onChange={aoMudar}
      placeholder={placeholder ?? '(13) 99999-9999'}
      inputRef={ref}
      slotProps={{
        ...slotProps,
        htmlInput: {
          inputMode: 'tel',
          autoComplete: 'tel',
          maxLength: 20,
          ...htmlInputExtra,
          onBeforeInput: (e: FormEvent<HTMLInputElement>) => {
            tipoEdicao.current = (e.nativeEvent as InputEvent).inputType;
          },
        },
      }}
    />
  );
}
