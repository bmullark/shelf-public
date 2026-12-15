const ONBOARDING_USE_CASES = ['training', 'household', 'shopping', 'tasks'];

/**
 * `PUT /users/me` update for finishing (or skipping) the welcome wizard. Only
 * `completed: true` changes anything; the wizard can't be re-opened via the API.
 */
function onboardingCompletion({ completed, useCases } = {}, now = new Date()) {
  if (completed !== true) return {};
  const picked = Array.isArray(useCases) ? useCases.filter((u) => ONBOARDING_USE_CASES.includes(u)) : [];
  return {
    'onboarding.pending': false,
    'onboarding.completedAt': now,
    'onboarding.useCases': [...new Set(picked)],
  };
}

module.exports = { ONBOARDING_USE_CASES, onboardingCompletion };
