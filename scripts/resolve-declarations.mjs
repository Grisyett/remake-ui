import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export function resolveDeclarations(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      resolveDeclarations(file);
      continue;
    }
    if (!entry.name.endsWith('.d.ts')) continue;

    let source = readFileSync(file, 'utf8');
    const replacements = [];
    for (const reference of ts.preProcessFile(source, true, true).importedFiles) {
      const specifier = reference.fileName;
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) continue;
      const start = reference.pos + 1;
      const end = start + specifier.length;
      if (source.slice(start, end) !== specifier) {
        throw new Error(`Cannot locate declaration import ${specifier} in ${file}`);
      }
      const target = resolve(dirname(file), specifier);
      let replacement;
      if (specifier.endsWith('.js')) {
        if (!existsSync(`${target.slice(0, -3)}.d.ts`)) {
          throw new Error(`Unresolved declaration import ${specifier} in ${file}`);
        }
        replacement = specifier;
      } else if (existsSync(`${target}.d.ts`)) {
        replacement = `${specifier}.js`;
      } else if (existsSync(resolve(target, 'index.d.ts'))) {
        replacement = `${specifier}/index.js`;
      } else {
        throw new Error(`Unresolved declaration import ${specifier} in ${file}`);
      }
      if (replacement !== specifier) replacements.push({ start, end, replacement });
    }
    for (const { start, end, replacement } of replacements.sort((a, b) => b.start - a.start)) {
      source = source.slice(0, start) + replacement + source.slice(end);
    }
    if (replacements.length) writeFileSync(file, source);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  resolveDeclarations(resolve('dist'));
}
