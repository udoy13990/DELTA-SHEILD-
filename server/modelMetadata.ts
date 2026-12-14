export const MODEL_VERSION = 'PredictAI-ARX-v3.0';
export const MODEL_ARCHITECTURE = 'Standardized ARX ridge regression; validation-selected persistence baseline';
let lastEvaluatedAt: string | null = null;
export function recordEvaluation(timestamp: string) { lastEvaluatedAt = timestamp; }
export function getLastEvaluation() { return lastEvaluatedAt; }
