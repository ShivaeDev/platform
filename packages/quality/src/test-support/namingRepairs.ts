import { expect } from "@effect/vitest";
import type { Findings } from "#rule.ts";

// One row per file: what the check says about it, beside the words that its message has to hold.
export function namingRepairs(findings: Findings, misnamed: Readonly<Record<string, readonly [content: string, repair: string]>>) {
	return Object.entries(misnamed).map(
		([path, [, repair]]) =>
			[path, findings.filter(({ file }) => file === path).map(({ message }) => message), [expect.stringContaining(repair)]] as const,
	);
}
