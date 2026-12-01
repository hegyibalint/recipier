import assert from 'node:assert/strict';
import { test } from 'vitest';
import { summarizeShoppingList } from './shopping-list.ts';

test('shopping totals only add matching ingredient IDs, names, descriptions and units', () => {
  const [soft, hard, differentName, differentId, unspecified] = summarizeShoppingList([
    { id: 'tofu', name: ' tofu ', description: ' Soft tofu ', amount: 100, unit: 'g' },
    { id: 'tofu', name: 'TOFU', description: 'SOFT TOFU', amount: 200, unit: ' g ' },
    { id: 'tofu', name: 'Tofu', description: 'Soft tofu', amount: 1, unit: 'block' },
    { id: 'tofu', name: 'Tofu', description: 'Soft tofu', amount: null, unit: null },
    { id: 'tofu', name: 'Tofu', description: 'Hard tofu', amount: 400, unit: 'g' },
    { id: 'tofu', name: 'Bean curd', description: 'Soft tofu', amount: 500, unit: 'g' },
    { id: 'bean-curd', name: 'Tofu', description: 'Soft tofu', amount: 600, unit: 'g' },
    { id: 'tofu', name: 'Tofu', amount: 700, unit: 'g' },
  ]);
  assert.deepEqual(soft, {
    id: 'tofu', name: 'Tofu', description: 'Soft tofu', hasUnquantifiedMentions: true,
    quantities: [{ amount: 300, unit: 'g' }, { amount: 1, unit: 'block' }],
  });
  assert.deepEqual([hard, differentName, differentId, unspecified], [
    { id: 'tofu', name: 'Tofu', description: 'Hard tofu', amount: 400 },
    { id: 'tofu', name: 'Bean curd', description: 'Soft tofu', amount: 500 },
    { id: 'bean-curd', name: 'Tofu', description: 'Soft tofu', amount: 600 },
    { id: 'tofu', name: 'Tofu', amount: 700 },
  ].map(({ amount, ...label }) => ({
    ...label, quantities: [{ amount, unit: 'g' }], hasUnquantifiedMentions: false,
  })));
  assert.throws(() => summarizeShoppingList(Array.from({ length: 2 }, () => ({
    id: 'salt', name: 'salt', amount: Number.MAX_VALUE, unit: 'g',
  }))), /supported numeric range/);
});

test('original names add packaging labels without splitting shopping groups', () => {
  const base = { id: 'doubanjiang', name: 'fermented chili bean paste', amount: 1, unit: 'tbsp' };
  assert.deepEqual(summarizeShoppingList([
    base,
    { ...base, original_name: ' 豆瓣酱 ' },
    { ...base, original_name: '豆瓣酱' },
    { ...base, original_name: '豆瓣醬' },
  ]), [{
    id: 'doubanjiang', name: 'Fermented chili bean paste', original_names: ['豆瓣酱', '豆瓣醬'],
    quantities: [{ amount: 4, unit: 'tbsp' }], hasUnquantifiedMentions: false,
  }]);
});
