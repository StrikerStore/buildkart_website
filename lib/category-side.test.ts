import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StorefrontNavCategoryDto } from '@StrikerStore/contract';
import { categorySide } from './category-side.ts';

const cat = (slug: string, productCount: number, children: StorefrontNavCategoryDto[] = []) =>
  ({ slug, productCount, nameEn: slug, children }) as unknown as StorefrontNavCategoryDto;
const shown = (side: ReturnType<typeof categorySide>) =>
  side.entries.map((e) => (e.current ? '*' : '') + (e.all ? 'all:' : '') + e.category.slug);

const tree = [
  cat('cement', 4),
  cat('wires', 2, [cat('empty', 0), cat('cables', 3), cat('mcb', 1)]),
  cat('paint', 0, [cat('primer', 0)]),
];

test('a main category opens on its first sub-category with products', () => {
  assert.equal(categorySide(tree, 'wires', false).redirectSlug, 'cables');
  assert.equal(categorySide(tree, 'cables', false).redirectSlug, null);
});

test('a sub-category lists its siblings, then products filed in none of them', () => {
  assert.deepEqual(shown(categorySide(tree, 'mcb', false)), [
    'empty',
    'cables',
    '*mcb',
    'all:wires',
  ]);
  assert.deepEqual(shown(categorySide(tree, 'wires', true)), [
    'empty',
    'cables',
    'mcb',
    '*all:wires',
  ]);
});

test('no "All products" once every product has a sub-category', () => {
  const filed = [cat('wires', 0, [cat('cables', 3)])];
  assert.deepEqual(shown(categorySide(filed, 'cables', false)), ['*cables']);
});

test('a category without sub-categories lists the main ones', () => {
  assert.deepEqual(shown(categorySide(tree, 'cement', false)), ['*cement', 'wires', 'paint']);
});

test('a main category whose sub-categories are all empty stays put', () => {
  const side = categorySide(tree, 'paint', false);
  assert.equal(side.redirectSlug, null);
  assert.deepEqual(shown(side), ['primer']);
});

test('a category missing from the tree still gets the main list', () => {
  assert.deepEqual(shown(categorySide(tree, 'gone', false)), ['cement', 'wires', 'paint']);
});
