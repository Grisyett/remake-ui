import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as root from '@remakelive/ui';
import * as advanced from '@remakelive/ui/advanced';
import * as icons from '@remakelive/ui/icons';

for (const name of ['Button', 'Radio', 'ComboBox', 'List', 'DateRange']) {
  assert.ok(root[name], `Missing root export ${name}`);
}
const components = [
  'BackButton', 'IconButton', 'DateText', 'ConfirmDialog', 'Dialog', 'DialogRefreshBar', 'Disclosure',
  'EditorDocumentBar', 'EditorHistoryControls', 'FileDrop', 'FileUpload', 'FloatingPanel', 'ImportDialog',
  'JsonDiff', 'JsonEditor', 'JsonView', 'JsonDiffRows', 'JsonTreeView', 'KeyValueEditor', 'MasterDetailLayout',
  'Markdown', 'MarkdownSpan', 'ContextMenu', 'IconSelect', 'Menu', 'MenuBar', 'MenuList', 'Notification',
  'Panel', 'SchemaForm', 'SchemaFieldControl', 'SchemaFieldRows', 'SchemaMediaControl', 'SchemaOptionControl',
  'SchemaTextControl', 'SearchSelect', 'Segmented', 'SettingsDisclosure', 'SpinBox', 'Status', 'Table',
  'Tabs', 'TagsInput', 'PasswordField', 'vTooltip', 'uiLocaleKey', 'useUiLocale',
];
for (const name of components) assert.ok(advanced[name], `Missing advanced export ${name}`);
assert.ok(icons.BaseIcon);
assert.ok(icons.IconClose);
assert.equal(Object.keys(icons).filter(name => name.startsWith('Icon')).length, 106);

const require = createRequire(import.meta.url);
const cssRoots = ['@remakelive/ui/styles.css', '@remakelive/ui/advanced.css'];
const seen = new Set();
function checkCss(file) {
  if (seen.has(file)) return;
  seen.add(file);
  assert.ok(existsSync(file), `Missing stylesheet ${file}`);
  const css = readFileSync(file, 'utf8');
  for (const match of css.matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
    assert.ok(match[1].startsWith('.'), `Unexpected external stylesheet ${match[1]}`);
    checkCss(resolve(dirname(file), match[1]));
  }
}
for (const path of cssRoots) checkCss(require.resolve(path));
assert.ok(seen.size >= 45);

const dist = dirname(fileURLToPath(import.meta.resolve('@remakelive/ui/advanced')));
const rootEntry = readFileSync(fileURLToPath(import.meta.resolve('@remakelive/ui')), 'utf8');
assert.doesNotMatch(rootEntry, /from\s*['"]\.\/(?:advanced|icons)\.js['"]/);
for (const entry of readdirSync(dist, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
  const source = readFileSync(resolve(dist, entry.name), 'utf8');
  assert.doesNotMatch(source, /vue-i18n|demo\/catalog-kit|@\/shared/);
}
console.log(`Verified ${components.length} advanced exports, 106 icons, and ${seen.size} stylesheets.`);
