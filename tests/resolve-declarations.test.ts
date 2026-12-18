import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveDeclarations } from '../scripts/resolve-declarations.mjs';

describe('declaration specifiers', () => {
  it('resolves modules without changing literals or runtime files', () => {
    const root = mkdtempSync(join(tmpdir(), 'remake-declarations-'));
    try {
      const inner = join(root, 'inner');
      mkdirSync(join(inner, 'fields'), { recursive: true });
      for (const path of ['parent.d.ts', 'inner/fields/index.d.ts', 'inner/Widget.vue.d.ts', 'inner/other.d.ts']) {
        writeFileSync(join(root, path), 'export {};\n');
      }
      const declaration = [
        "export { Field } from './fields';",
        'import type { Widget } from "./Widget.vue";',
        "type Parent = import('../parent').Parent;",
        "export { Other } from './other.js';",
        "import type { Ref } from 'vue';",
        "type Text = \"from './not-a-module'\";",
        "// export { Hidden } from './missing';",
      ].join('\n');
      const main = join(inner, 'main.d.ts');
      const runtime = join(inner, 'main.js');
      writeFileSync(main, declaration);
      writeFileSync(runtime, "import './other';\n");
      resolveDeclarations(root);
      const resolved = readFileSync(main, 'utf8');
      expect(resolved).toContain("from './fields/index.js'");
      expect(resolved).toContain('from "./Widget.vue.js"');
      expect(resolved).toContain("import('../parent.js')");
      expect(resolved).toContain("from './other.js'");
      expect(resolved).toContain("from 'vue'");
      expect(resolved).toContain('"from \'./not-a-module\'"');
      expect(resolved).toContain("// export { Hidden } from './missing';");
      expect(readFileSync(runtime, 'utf8')).toBe("import './other';\n");
      resolveDeclarations(root);
      expect(readFileSync(main, 'utf8')).toBe(resolved);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('fails on unresolved relative declaration imports', () => {
    const root = mkdtempSync(join(tmpdir(), 'remake-declarations-'));
    try {
      writeFileSync(join(root, 'index.d.ts'), "export * from './missing';\n");
      expect(() => resolveDeclarations(root)).toThrow('Unresolved declaration import ./missing');
      writeFileSync(join(root, 'index.d.ts'), "export * from './missing.js';\n");
      writeFileSync(join(root, 'missing.js.d.ts'), 'export {};\n');
      expect(() => resolveDeclarations(root)).toThrow('Unresolved declaration import ./missing.js');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
