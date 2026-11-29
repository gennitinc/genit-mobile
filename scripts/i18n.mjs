// Keeps src/locales/{es,fr}.json in step with the UI copy.
//
//   npm run i18n                 collect strings, reuse the web app's translations, list what is missing
//   npm run i18n -- --merge f.json   add translations from { "es": { key: text }, "fr": { ... } }
//
// Keys are the English text passed to t() and the copy in label/title-style
// properties (lists defined outside components, translated where they render).
// Missing strings show in English until translated.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');
const web = path.resolve(root, '../gennit-app');
const targets = ['es', 'fr'];
const COPY_PROPS = new Set(['title', 'label', 'subtitle', 'description', 'message', 'hint', 'placeholder', 'caption']);
// Brand names and sample values (code, addresses, time zones) stay as they are.
const KEEP = new Set([
  'Genit', 'Pro', 'OK', '{"key": "value"}', '{{trigger.message}}', '@handle', 'Africa/Lagos',
  'gmail,ana@company.com,Ana\nwhatsapp,+15551234567,Ben',
]);

const looksLikeCopy = (s) =>
  /[A-Za-z]{2,}/.test(s) && s.length < 400 && !/^https?:|^\/|^#|^[a-z0-9_.:-]+$|^[a-z]+[A-Z][A-Za-z0-9]*$|\.(png|jpe?g|svg|mp4|webp)$/.test(s);

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.tsx?$/.test(entry.name) && !/\.d\.ts$|brand-svgs|lib\/i18n\.ts$/.test(file) ? [file] : [];
  });
}

const literal = (node) => (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) ? node.text : '');

function collect(file, keys) {
  const tsx = file.endsWith('.tsx');
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const add = (node) => {
    if (ts.isParenthesizedExpression(node)) return add(node.expression);
    if (ts.isConditionalExpression(node)) return add(node.whenTrue), add(node.whenFalse);
    const text = literal(node);
    if (text && looksLikeCopy(text)) keys.add(text);
  };
  (function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['t', 'tr'].includes(node.expression.text) && node.arguments.length) {
      add(node.arguments[0]);
    }
    // Lists of options and menu entries; API modules carry server fields, not copy.
    if (tsx && ts.isPropertyAssignment(node) && COPY_PROPS.has(node.name.getText(sf).replace(/["']/g, ''))) add(node.initializer);
    ts.forEachChild(node, visit);
  })(sf);
}

/** The web app's dictionaries: generated JSON plus the hand-written ones in lib/i18n.ts. */
function webDictionaries() {
  const result = Object.fromEntries(targets.map((language) => [language, {}]));
  if (!fs.existsSync(web)) return result;
  for (const language of targets) {
    const generated = path.join(web, 'locales', `${language}.generated.json`);
    if (fs.existsSync(generated)) Object.assign(result[language], JSON.parse(fs.readFileSync(generated, 'utf8')));
  }
  const manualFile = path.join(web, 'lib/i18n.ts');
  if (fs.existsSync(manualFile)) {
    const sf = ts.createSourceFile(manualFile, fs.readFileSync(manualFile, 'utf8'), ts.ScriptTarget.Latest, true);
    for (const statement of sf.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const declaration of statement.declarationList.declarations) {
        const name = ts.isIdentifier(declaration.name) ? declaration.name.text : '';
        if (!targets.includes(name) || !declaration.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) continue;
        for (const property of declaration.initializer.properties) {
          if (!ts.isPropertyAssignment(property)) continue;
          const key = literal(property.name) || (ts.isIdentifier(property.name) ? property.name.text : '');
          const value = literal(property.initializer);
          // Hand-written entries win over generated ones.
          if (key && value) result[name][key] = value;
        }
      }
    }
  }
  return result;
}

const straighten = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

const keys = new Set();
for (const file of sourceFiles(path.join(root, 'src'))) collect(file, keys);
// Language names, shown in the picker through t(option.english).
for (const key of ['English', 'Spanish', 'French']) keys.add(key);
for (const key of KEEP) keys.delete(key);

const mergeIndex = process.argv.indexOf('--merge');
const merge = mergeIndex > 0 ? JSON.parse(fs.readFileSync(process.argv[mergeIndex + 1], 'utf8')) : {};
const fromWeb = webDictionaries();
const missingReport = {};

for (const language of targets) {
  const file = path.join(root, 'src/locales', `${language}.json`);
  const current = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const webByStraight = new Map(Object.entries(fromWeb[language]).map(([key, value]) => [straighten(key), value]));
  const next = {};
  const missing = [];
  for (const key of [...keys].sort((a, b) => a.localeCompare(b))) {
    const value =
      merge[language]?.[key] ?? current[key] ?? fromWeb[language][key] ?? webByStraight.get(straighten(key));
    if (value) next[key] = value;
    else missing.push(key);
  }
  fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  missingReport[language] = missing;
  console.log(`${language}: ${Object.keys(next).length} translated, ${missing.length} missing`);
}

const reportFile = path.join(root, 'scripts/i18n-missing.json');
const anyMissing = targets.some((language) => missingReport[language].length);
if (anyMissing) {
  fs.writeFileSync(reportFile, `${JSON.stringify(missingReport, null, 2)}\n`);
  console.log(`Missing strings listed in ${path.relative(root, reportFile)}`);
} else if (fs.existsSync(reportFile)) fs.rmSync(reportFile);
console.log(`${keys.size} UI strings in the app.`);
