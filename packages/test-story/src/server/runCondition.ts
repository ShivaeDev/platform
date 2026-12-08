import type { RunRequirement } from "@shivaedev/test/types.ts";

export function kitRuns(requirement: RunRequirement | undefined): boolean {
	return requirement?.configured ?? true;
}

export function skipNotice(name: string, requirement: RunRequirement | undefined): string | undefined {
	return requirement !== undefined && !requirement.configured ? `${name} skipped: ${requirement.requirement}` : undefined;
}

// A composed kit names the first unmet requirement of its parts, so its notice says what to set.
export function composedRequirement(requirements: readonly (RunRequirement | undefined)[]): RunRequirement | undefined {
	return requirements.find((requirement) => requirement !== undefined && !requirement.configured);
}
