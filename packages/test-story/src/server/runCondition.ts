export interface RunRequirement {
	readonly configured: boolean;
	readonly requirement: string;
}

export type RunCondition = boolean | RunRequirement;

export function kitRuns(condition: RunCondition | undefined): boolean {
	return typeof condition === "object" ? condition.configured : condition !== false;
}

export function skipNotice(name: string, condition: RunCondition | undefined): string | undefined {
	return typeof condition === "object" && !condition.configured ? `${name} skipped: ${condition.requirement}` : undefined;
}

// A composed kit names the first unmet requirement of its parts, so its notice says what to set.
export function composedCondition(conditions: readonly (RunCondition | undefined)[]): RunCondition {
	const unmet = conditions.find((condition) => typeof condition === "object" && !condition.configured);
	return unmet ?? conditions.every(kitRuns);
}
