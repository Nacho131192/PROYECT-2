import { expect, test } from 'vitest';
import { fmt } from '../../src/ui/dom';

test('cifras en formato español', () => {
  expect(fmt(1410)).toBe('1410');
  expect(fmt(111801)).toBe('111.801');
});
