import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicates.length) throw new Error('Duplicate HTML ids: ' + [...new Set(duplicates)].join(', '));

for (const required of ['tab-add-btn', 'more-menu-btn', 'more-menu', 'menu-packages', 'py-worker-src', 'editor-container', 'output', 'run-btn']) {
  if (!ids.includes(required)) throw new Error('Required UI element is missing: #' + required);
}

let checked = 0;
for (const match of html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)) {
  const attrs = match[1];
  const source = match[2].trim();
  if (!source || /\\bsrc\\s*=/.test(attrs)) continue;
  try {
    new vm.Script(source, { filename: 'index.html:inline-script-' + (++checked) });
  } catch (error) {
    throw new Error('Inline script syntax error: ' + error.message);
  }
}
if (!html.includes('loadPackagesFromImports') || !html.includes('install_packages')) {
  throw new Error('Python package loading/installation hooks are missing');
}
console.log('Validated ' + checked + ' inline scripts and required editor controls.');
