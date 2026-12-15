import { readFileSync, writeFileSync } from 'node:fs';
import { render } from 'pele';

const source = readFileSync('docs/architecture.mmd', 'utf8');
const { svg } = render(source, { fontFamily: 'Arial, sans-serif', padding: 20, links: false, images: false });
const theme = '--pele-bg:#fff;--pele-fg:#343247;--pele-line:#bc1c26;--pele-border:#a4a8c0;--pele-surface:#f2f3f8;--pele-muted:#545971';
writeFileSync('docs/architecture.svg', svg.replace('<svg ', `<svg data-renderer="Pele" `).replace('>', `><style>svg{${theme}}</style>`) + '\n');
