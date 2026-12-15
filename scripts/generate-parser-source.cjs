const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const input = path.join(root, 'src/data/parsePortalDocument.ts');
const output = path.join(root, 'src/data/parserSource.generated.ts');
const options = {
  compilerOptions: { target: ts.ScriptTarget.ES2018, module: ts.ModuleKind.ESNext, removeComments: true, newLine: ts.NewLineKind.LineFeed },
};
const compiled = ts.transpileModule(fs.readFileSync(input, 'utf8'), options).outputText.trim();
const helper = ts.transpileModule(fs.readFileSync(path.join(root, 'src/data/browserLinks.ts'), 'utf8'), options).outputText.trim();
const parser = compiled.replace(/^import \{ safeBrowserUrl \} from ['"]\.\/browserLinks\.ts['"];\s*/m, '').replace(/^export function parsePortalDocument/m, 'function parsePortalDocument');
const links = helper.replace(/^export /gm, '');
if (!parser.startsWith('function parsePortalDocument(') || /^\s*(import|export)\s/m.test(parser + '\n' + links)) {
  throw new Error('The generated parser may include only the explicit browserLinks helper, with no other runtime imports.');
}
const source = `(function () {\n${links}\n${parser}\nreturn parsePortalDocument;\n})()`;
const weekly = ts.transpileModule(fs.readFileSync(path.join(root, 'src/data/parseWeeklyTimetable.ts'), 'utf8'), options).outputText.trim().replace(/^export function parseWeeklyTimetable/m, 'function parseWeeklyTimetable');
if (!weekly.startsWith('function parseWeeklyTimetable(') || /^\s*(import|export)\s/m.test(weekly)) throw new Error('The weekly parser must remain self-contained.');
const service = ts.transpileModule(fs.readFileSync(path.join(root, 'src/data/parseService.ts'), 'utf8'), options).outputText.trim().replace(/^export function parseService/m, 'function parseService');
if (!service.startsWith('function parseService(') || /^\s*(import|export)\s/m.test(service)) throw new Error('The service parser must remain self-contained.');
const generated = '// Generated parsers. Do not edit by hand.\n'
  + '// Explicit source survives Hermes bytecode compilation; Function.toString() does not.\n'
  + `export const PORTAL_PARSER_SOURCE = ${JSON.stringify(source)};\n`
  + `export const SERVICE_PARSER_SOURCE = ${JSON.stringify(service)};\n`
  + `export const WEEKLY_PARSER_SOURCE = ${JSON.stringify(weekly)};\n`;

if (process.argv.includes('--check')) {
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== generated) {
    console.error('Parser source is stale. Run npm run generate:parser.');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(output, generated);
  console.log('Generated the engine-independent WebView parser source.');
}
