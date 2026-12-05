// Lint with ESLint, for real mistakes only (a variable used but never defined, duplicate keys, code after a return,
// assigning to a const, and the like). Style is not checked. Runs on every JavaScript file and on the page's inline scripts.
//   node bud-and-things/tools/lint.js          (ESLINT_PATH points at an installed eslint package; without it, npx fetches one)
// Run by .github/workflows/audit.yml.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const tmp = path.join(root, '.lint-tmp'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp); const files = [];
const skip = /(^|\/)(vendor|node_modules|\.preview)\//;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(root)) {
  const rel = path.relative(root, f).replace(/\\/g, '/'); if (skip.test(rel + '/') || skip.test(rel)) continue;
  if (/^(prototype|tools|supabase)\/.*\.js$/.test(rel)) files.push(f);
  if (/^prototype\/.*\.html$/.test(rel)) { // the page's own scripts
    const html = fs.readFileSync(f, 'utf8'); let i = 0;
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) { if (/type=/.test(m[1])) continue; const out = path.join(tmp, rel.replace(/[\/.]/g, '_') + '.' + (++i) + '.js'); fs.writeFileSync(out, m[2]); files.push(out); }
  }
}
const cfg = path.join(tmp, 'eslint.config.mjs');
fs.writeFileSync(cfg, `
import globals from ${JSON.stringify(path.join(process.env.ESLINT_PATH ? path.dirname(process.env.ESLINT_PATH) : '', 'globals/index.js').replace(/\\/g, '/') || 'globals')};
export default [{
  files: ['**/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, ...globals.node, BT_CONFIG: 'readonly', BTDB: 'writable', BTFest: 'writable', BTInvoice: 'writable', BTImport: 'writable', qrcode: 'readonly', fbq: 'readonly', gtag: 'readonly', dataLayer: 'writable' } },
  rules: { 'no-undef': 'error', 'no-dupe-keys': 'error', 'no-dupe-args': 'error', 'no-unreachable': 'error', 'no-redeclare': ['error', { builtinGlobals: false }], 'no-const-assign': 'error', 'no-func-assign': 'error', 'no-self-assign': 'error', 'use-isnan': 'error', 'valid-typeof': 'error', 'no-unsafe-negation': 'error', 'no-sparse-arrays': 'error', 'no-dupe-else-if': 'error', 'no-dupe-class-members': 'error', 'getter-return': 'error', 'no-loss-of-precision': 'error', 'no-import-assign': 'error', 'no-unsafe-finally': 'error', 'no-invalid-regexp': 'error', 'no-compare-neg-zero': 'error' }
}, { files: ['prototype/products3d.js', 'prototype/room3d.js', 'tools/**/*.mjs'], languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.browser } }, rules: { 'no-undef': 'error' } }];`);
const bin = process.env.ESLINT_PATH ? [process.execPath, path.join(process.env.ESLINT_PATH, 'bin/eslint.js')] : ['npx', '--yes', 'eslint@9.17.0'];
const r = cp.spawnSync(bin[0], [...bin.slice(1), '--no-config-lookup', '-c', cfg, ...files], { encoding: 'utf8', cwd: root });
process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '');
console.log(r.status === 0 ? `Lint passed: ${files.length} files.` : `Lint found problems in ${files.length} files.`);
fs.rmSync(tmp, { recursive: true, force: true }); process.exit(r.status || 0);
