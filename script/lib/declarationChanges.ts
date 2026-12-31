import { Order } from "effect";
import type { Source } from "@shivaedev/releases/model.ts";

export const declarationFields = ["dependencies", "optionalDependencies", "peerDependencies"] as const;

export type Declarations = Readonly<Partial<Record<(typeof declarationFields)[number], Readonly<Record<string, string>> | undefined>>>;

export function declarationChanges(published: Declarations, current: Declarations): readonly string[] {
	return declarationFields.flatMap((field) => {
		const before = published[field] ?? {};
		const after = current[field] ?? {};
		return [...new Set([...Object.keys(before), ...Object.keys(after)])]
			.sort((left, right) => left.localeCompare(right))
			.flatMap((name) =>
				before[name] === after[name] ? [] : [`${field}.${name} is ${after[name] ?? "absent"} here and ${before[name] ?? "absent"} on npm`],
			);
	});
}

const DRIFT_NOTES = {
	declarations: "Align published dependency requirements with the workspace.",
	source: "Publish internal changes that other packages of this release build on.",
};

export interface Drift {
	readonly kind: keyof typeof DRIFT_NOTES;
	readonly name: string;
}

export function driftChangeset(drift: readonly Drift[]): Source | undefined {
	const sorted = [...drift].sort((left, right) => Order.String(left.name, right.name));
	return sorted.length === 0
		? undefined
		: {
				name: "release-drift.md",
				text: `---\n${sorted.map(({ name }) => `"${name}": patch`).join("\n")}\n---\n\n### Changed\n\n${sorted.map(({ kind, name }) => `- \`${name}\`: ${DRIFT_NOTES[kind]}`).join("\n")}\n`,
			};
}
