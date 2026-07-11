// Free tier: ~10-12 resumes based on actual API cost
// Each tailor uses ~3,500-4,500 tokens; with 5× output weight ≈ 6,000 weighted tokens
// 70,000 weighted tokens ≈ 10-12 tailors ≈ ₹40 API cost
export const FREE_TOKEN_BUDGET = 70_000;

// Legacy tier budgets kept for backward-compat (admin accounts etc.)
export const TIER_BUDGETS: Record<string, number> = {
  free: FREE_TOKEN_BUDGET,
  pro: 2_500_000,
  premium: 999_999_999,
};

// Claude Sonnet pricing: $3/M input, $15/M output → weight output 5× so 1 weighted token ≈ $3/M
export function weightedTokens(inputTokens: number, outputTokens: number): number {
  return inputTokens + outputTokens * 5;
}

// Convert weighted tokens → approximate INR cost
export function tokensToInr(weightedToks: number): number {
  const usdPer1M = 15;
  const inrPerUsd = 85;
  return (weightedToks / 1_000_000) * usdPer1M * inrPerUsd;
}

// Approximate remaining free resumes from weighted token balance
export function remainingFreeResumes(totalUsed: number): number {
  const remaining = Math.max(0, FREE_TOKEN_BUDGET - totalUsed);
  return Math.floor(remaining / 6_000);
}
