export const Constants = Object.freeze({
  CHECK_INTERVAL_MS: 1000 * 60 * 2,
  DEFAULT_BRANCH_FALLBACK: 'main',
  MAIN_BRANCH_NAMES: ['main', 'master'] as const,
  WARNING_MESSAGE_PREFIX: '⚠️ Sua branch',
});
