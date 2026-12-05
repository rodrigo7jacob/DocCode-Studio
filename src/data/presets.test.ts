import test from 'node:test';
import assert from 'node:assert/strict';
import { getPresetsByLevel } from './presets';
import type { DidacticLevel } from '../types/docCode';

test('getPresetsByLevel returns 3 distinct presets matching each didactic level', () => {
  const levels: DidacticLevel[] = ['Básico', 'Intermediário', 'Avançado'];
  const allIds = new Set<string>();

  for (const level of levels) {
    const presets = getPresetsByLevel(level);
    assert.equal(presets.length, 3);
    for (const preset of presets) {
      assert.equal(preset.level, level);
      assert.ok(preset.label.trim().length > 0);
      assert.ok(preset.idea.trim().length >= 10);
      assert.ok(preset.technologies.trim().length > 0);
      assert.equal(allIds.has(preset.id), false);
      allIds.add(preset.id);
    }
  }
});
