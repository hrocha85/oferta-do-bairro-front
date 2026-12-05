import { writeFileSync } from 'node:fs';
import { cssVars } from '../src/theme/tokens.ts';
const body = Object.entries(cssVars).map(([k, v]) => `  ${k}: ${v};`).join('\n');
writeFileSync(new URL('../src/theme/theme.css', import.meta.url), `/* GERADO de src/theme/tokens.ts: npm run tema:css. Não edite à mão. */\n:root {\n${body}\n}\n`);
