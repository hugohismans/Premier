// Logique des nombres, sans aucun lien avec l'affichage.

export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

// Paire de facteurs la plus équilibrée, le plus petit d'abord : 12 → [3, 4].
// Renvoie null si le nombre ne peut pas être coupé.
export function balancedPair(n) {
  for (let d = Math.floor(Math.sqrt(n)); d >= 2; d--) {
    if (n % d === 0) return [d, n / d];
  }
  return null;
}

// Facteurs premiers dans l'ordre croissant : 12 → [2, 2, 3].
export function primeFactors(n) {
  const factors = [];
  for (let d = 2; d * d <= n; d++) {
    while (n % d === 0) {
      factors.push(d);
      n /= d;
    }
  }
  if (n > 1) factors.push(n);
  return factors;
}
