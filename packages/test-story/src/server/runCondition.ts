import type { RunRequirement } from "@shivaedev/test/types.ts";

export function kitRuns(requirement: RunRequirement | undefined): boolean {
	return requirement?.configured ?? true;
}

export function skipNotice(name: string, requirement: RunRequirement | undefined): string | undefined {
	return requirement !== undefined && !requirement.configured ? `${name} skipped: ${requirement.requirement}` : undefined;
}
