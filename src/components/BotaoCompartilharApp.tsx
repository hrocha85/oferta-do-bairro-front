import { Button } from '@mui/material';
import { executarCompartilhamentoApp } from '../data/compartilharApp';
import { Icon } from './ui';

/** Ação permanente de compartilhar o app (Perfil, Sobre). */
export function BotaoCompartilharApp({
  fullWidth = true,
  variant = 'outlined',
}: {
  fullWidth?: boolean;
  variant?: 'outlined' | 'contained';
}) {
  return (
    <Button
      variant={variant}
      size="compact"
      fullWidth={fullWidth}
      startIcon={<Icon name="chat" size={20} />}
      onClick={() => void executarCompartilhamentoApp()}
      sx={{ minHeight: 44 }}
    >
      Compartilhar o app
    </Button>
  );
}