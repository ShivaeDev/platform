// Adding a provider checks the password, so it gets the budget that Better Auth gives its own password checks.
export const attemptLimits = {
	"/link-social": { max: 3, window: 10 },
	"/sign-in/anonymous": { max: 5, window: 3600 },
};
