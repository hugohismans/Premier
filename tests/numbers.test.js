import test from 'node:test';
import assert from 'node:assert/strict';
import { balancedPair, isPrime, primeFactors } from '../js/numbers.js';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

test('primalité de 0 à 100', () => {
  for (let n = 0; n <= 100; n++) assert.equal(isPrime(n), PRIMES.includes(n), `${n}`);
});

test('coupe la plus équilibrée, exemples connus', () => {
  const examples = { 4: [2, 2], 12: [3, 4], 36: [6, 6], 51: [3, 17], 57: [3, 19], 87: [3, 29], 91: [7, 13], 100: [10, 10] };
  for (const [n, pair] of Object.entries(examples)) assert.deepEqual(balancedPair(Number(n)), pair);
});

test('coupe la plus équilibrée de 2 à 100', () => {
  for (let n = 2; n <= 100; n++) {
    const pair = balancedPair(n);
    if (PRIMES.includes(n)) {
      assert.equal(pair, null, `${n}`);
      continue;
    }
    const [a, b] = pair;
    assert.equal(a * b, n);
    assert.ok(a > 1 && a <= b, `${n} ne doit jamais donner 1`);
    for (let d = a + 1; d * d <= n; d++) assert.notEqual(n % d, 0, `${n} a une paire plus équilibrée`);
  }
});

test('décomposition complète de 2 à 100', () => {
  assert.deepEqual(primeFactors(12), [2, 2, 3]);
  assert.deepEqual(primeFactors(97), [97]);
  for (let n = 2; n <= 100; n++) {
    const factors = primeFactors(n);
    assert.equal(factors.reduce((a, b) => a * b, 1), n);
    assert.ok(factors.every((f) => PRIMES.includes(f)), `${n}`);
    assert.deepEqual(factors, [...factors].sort((a, b) => a - b));
  }
});

test('couper encore et encore donne la même décomposition', () => {
  const cutAll = (n) => balancedPair(n)?.flatMap(cutAll) ?? [n];
  for (let n = 2; n <= 100; n++) {
    assert.deepEqual(cutAll(n).sort((a, b) => a - b), primeFactors(n));
  }
});
