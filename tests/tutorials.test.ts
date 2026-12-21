import { expect, test } from 'bun:test';
import { filterTutorials, type TutorialEntry } from '../src/tutorials/types';

const groups = [{ id: 'stats', label: 'Estadísticas' }];
const entries: TutorialEntry[] = [
  { id: 'b', category: 'stats', title: 'Sesión', description: 'Resumen', tags: ['LIVE'], steps: ['1', '2'] },
  { id: 'a', category: 'stats', title: 'Actividad', description: 'Ver datos', steps: ['1'] },
  { id: 'c', category: 'other', title: 'Conexión', description: 'LIVE', steps: ['1'] },
];

test('matches all words across category, title, description and tags ignoring case and accents', () => {
  expect(filterTutorials(entries, groups, '', ' live   estadisticas SESION resumen ', 'recommended', 'es'))
    .toEqual([entries[0]]);
  expect(filterTutorials(entries, groups, 'stats', 'conexion', 'recommended')).toEqual([]);
});

test('sorts within results, preserving source order for ties and recommendations', () => {
  expect(filterTutorials(entries, groups, '', '', 'shortest').map(item => item.id)).toEqual(['a', 'c', 'b']);
  expect(filterTutorials(entries, groups, 'stats', '', 'alphabetical', 'es').map(item => item.id)).toEqual(['a', 'b']);
  expect(filterTutorials(entries, groups, '', '', 'recommended').map(item => item.id)).toEqual(['b', 'a', 'c']);
});

test('uses the requested locale for case folding', () => {
  const items = [{ ...entries[0], title: 'IŞIK' }];
  expect(filterTutorials(items, groups, '', 'ışık', 'recommended', 'tr')).toEqual(items);
});
