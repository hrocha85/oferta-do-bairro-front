// Pergunta ao Chromium (CDP Page.getInstallabilityErrors) se a PWA é instalável
import { chromium } from 'playwright';
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await (await b.newContext()).newPage();
await p.goto((process.env.BASE ?? 'http://localhost:4173') + '/');
await p.waitForFunction(() => navigator.serviceWorker?.ready.then(() => true));
const s = await p.context().newCDPSession(p);
const r = await s.send('Page.getInstallabilityErrors');
const m = await s.send('Page.getAppManifest');
console.log('manifest url:', m.url, '| erros de manifest:', JSON.stringify(m.errors));
console.log('erros de instalação:', JSON.stringify(r.installabilityErrors));
await b.close();
