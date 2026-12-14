const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const input = path.join(root, 'src/data/parsePortalDocument.ts');
const output = path.join(root, 'src/data/parserSource.generated.ts');
const compiled = ts.transpileModule(fs.readFileSync(input, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2018, module: ts.ModuleKind.ESNext, removeComments: true, newLine: ts.NewLineKind.LineFeed },
}).outputText.trim();
const source = compiled.replace(/^export function parsePortalDocument/m, 'function parsePortalDocument');
if (!source.startsWith('function parsePortalDocument(') || /^\s*(import|export)\s/m.test(source)) {
  throw new Error('The parser must remain a self-contained function without runtime imports.');
}
const generated = '// Generated from parsePortalDocument.ts. Do not edit by hand.\n'
  + '// Explicit source survives Hermes bytecode compilation; Function.toString() does not.\n'
  + `export const PORTAL_PARSER_SOURCE = ${JSON.stringify(source)};\n`;

if (process.argv.includes('--check')) {
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== generated) {
    console.error('Parser source is stale. Run npm run generate:parser.');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(output, generated);
  console.log('Generated the engine-independent WebView parser source.');
}
