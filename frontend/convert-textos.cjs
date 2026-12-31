const fs = require('fs');
const path = require('path');

const srcDir = path.join(process.cwd(), 'src');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.jsx')) out.push(p);
  }
  return out;
}

const files = walk(srcDir);

const mapa = {
  'text-white': 'text-slate-900 dark:text-white',
  'text-slate-100': 'text-slate-900 dark:text-white',
  'text-slate-200': 'text-slate-900 dark:text-white',
  'text-gray-100': 'text-slate-900 dark:text-white',
  'text-gray-200': 'text-slate-900 dark:text-white',
  'text-slate-300': 'text-slate-500 dark:text-slate-400',
  'text-slate-400': 'text-slate-500 dark:text-slate-400',
  'text-gray-400': 'text-slate-500 dark:text-slate-400',
  'text-emerald-300': 'text-emerald-700 dark:text-emerald-400',
  'text-emerald-400': 'text-emerald-700 dark:text-emerald-400',
  'text-amber-300': 'text-amber-700 dark:text-amber-400',
  'text-amber-400': 'text-amber-700 dark:text-amber-400',
  'text-sky-300': 'text-sky-700 dark:text-sky-400',
  'text-sky-400': 'text-sky-700 dark:text-sky-400',
  'text-blue-300': 'text-sky-700 dark:text-sky-400',
  'text-blue-400': 'text-sky-700 dark:text-sky-400',
  'text-rose-300': 'text-rose-700 dark:text-rose-400',
  'text-rose-400': 'text-rose-700 dark:text-rose-400',
  'text-red-300': 'text-rose-700 dark:text-rose-400',
  'text-red-400': 'text-rose-700 dark:text-rose-400',
};

const claves = Object.keys(mapa).sort((a, b) => b.length - a.length);
const reUno = new RegExp('(?<!:)(?:' + claves.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![a-zA-Z])', 'g');

const reCls = /(className=")([^"]*)(")/g;
const reFondoSolido = /(^|\s)(bg-[a-z]+-(?:500|600|700|800|900))(?![a-z])/;
const reFondoSolidoDark = /(^|\s)dark:bg-[a-z]+-(?:500|600|700|800|900)(?![a-z])/;

let totalArchivos = 0;
for (const file of files) {
  let texto = fs.readFileSync(file, 'utf8');
  if (!reUno.test(texto)) continue;
  reUno.lastIndex = 0;

  texto = texto.replace(reCls, (m, prefix, body, suffix) => {
    if (!reUno.test(body)) return m;
    reUno.lastIndex = 0;
    if (reFondoSolido.test(body) && !reFondoSolidoDark.test(body)) return m;
    const nuevo = body.replace(reUno, (match) => mapa[match] || match);
    return prefix + nuevo + suffix;
  });

  fs.writeFileSync(file, texto);
  totalArchivos++;
}

console.log('Archivos procesados (textos KPI/tabla):', totalArchivos);