/** Pure numerical helpers. No network, synthetic fallbacks, or global model state. */
export const DAY_MS = 86_400_000;
export const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export function utcDate(now = Date.now()): string { return new Date(now).toISOString().slice(0, 10); }
export function dateOffset(date: string, days: number): string { return utcDate(Date.parse(date) + days * DAY_MS); }
export function completeSum(values: unknown[]): number | null {
  return values.length && values.every(finite) ? values.reduce<number>((sum, value) => sum + (value as number), 0) : null;
}
export function percentile(values: number[], probability: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * probability;
  const low = Math.floor(position);
  return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (position - low);
}
export function classificationMetrics(actual: number[], predicted: number[], threshold: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  actual.forEach((value, index) => {
    const positive = value >= threshold, detected = predicted[index] >= threshold;
    if (positive && detected) tp++; else if (positive) fn++; else if (detected) fp++; else tn++;
  });
  return {
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null,
    f1Score: tp + fn ? 2 * tp / (2 * tp + fp + fn) : null,
    accuracy: actual.length ? (tp + tn) / actual.length : null,
    positiveEvents: tp + fn, confusionMatrix: { tp, fp, fn, tn },
  };
}
export function regressionMetrics(actual: number[], predicted: number[]) {
  if (!actual.length || actual.length !== predicted.length) return { mae: null, rmse: null };
  const errors = actual.map((value, index) => predicted[index] - value);
  return { mae: errors.reduce((sum, error) => sum + Math.abs(error), 0) / errors.length,
    rmse: Math.sqrt(errors.reduce((sum, error) => sum + error * error, 0) / errors.length) };
}
export interface RidgeFit { weights: number[]; means: number[]; scales: number[] }
export function fitRidge(features: number[][], targets: number[], lambda: number): RidgeFit {
  if (!features.length || targets.length !== features.length) throw new Error('Insufficient regression samples');
  const width = features[0].length;
  if (features.some(row => row.length !== width || !row.every(finite)) || !targets.every(finite)) throw new Error('Non-finite regression input');
  const means = features[0].map((_, col) => col ? features.reduce((sum, row) => sum + row[col], 0) / features.length : 0);
  const scales = means.map((mean, col) => col ? Math.sqrt(features.reduce((sum, row) => sum + (row[col] - mean) ** 2, 0) / features.length) || 1 : 1);
  const matrix = Array.from({ length: width }, () => Array(width + 1).fill(0));
  features.forEach((row, index) => {
    const x = row.map((value, col) => (value - means[col]) / scales[col]);
    x.forEach((value, col) => { x.forEach((other, j) => { matrix[col][j] += value * other; }); matrix[col][width] += value * targets[index]; });
  });
  for (let i = 1; i < width; i++) matrix[i][i] += lambda;
  for (let col = 0; col < width; col++) {
    let pivot = col;
    for (let row = col + 1; row < width; row++) if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
    [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
    const divisor = matrix[col][col];
    if (!finite(divisor) || Math.abs(divisor) < 1e-10) throw new Error('Ill-conditioned regression');
    for (let j = col; j <= width; j++) matrix[col][j] /= divisor;
    for (let row = 0; row < width; row++) if (row !== col) {
      const factor = matrix[row][col];
      for (let j = col; j <= width; j++) matrix[row][j] -= factor * matrix[col][j];
    }
  }
  const weights = matrix.map(row => row[width]);
  if (!weights.every(finite)) throw new Error('Non-finite regression coefficients');
  return { weights, means, scales };
}
export function predictRidge(fit: RidgeFit, features: number[]): number {
  const prediction = features.reduce((sum, value, index) => sum + fit.weights[index] * (value - fit.means[index]) / fit.scales[index], 0);
  if (!finite(prediction)) throw new Error('Non-finite prediction');
  return Math.max(0, prediction);
}
/** Largest remainder apportionment conserves every integer resource budget. */
export function allocateBudget(total: number, weights: number[]): number[] {
  if (!Number.isSafeInteger(total) || total < 0 || weights.some(weight => !finite(weight) || weight < 0)) throw new Error('Invalid resource budget');
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!weights.length) return [];
  const shares = weights.map(weight => total * (sum ? weight / sum : 1 / weights.length));
  const result = shares.map(Math.floor);
  const order = shares.map((share, index) => ({ index, remainder: share - result[index] })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  const remaining = total - result.reduce((a, b) => a + b, 0);
  for (let i = 0; i < remaining; i++) result[order[i % order.length].index]++;
  return result;
}
