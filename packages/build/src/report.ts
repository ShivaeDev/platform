import { Data, Runtime } from "effect";

export type FileOutcome =
	| { readonly output: string; readonly status: "current" | "missing" | "stale" | "written" }
	// A generated file whose module is gone.
	| { readonly module: string; readonly output: string; readonly status: "orphaned" | "removed" };

export interface GenerateReport {
	readonly awaitsFile: boolean;
	readonly files: readonly FileOutcome[];
	readonly inputs: readonly string[];
}

export function problemOf(outcome: FileOutcome): string | undefined {
	switch (outcome.status) {
		case "missing":
		case "stale":
			return `${outcome.output} is ${outcome.status}; run \`pnpm generate\``;
		case "orphaned":
			return `${outcome.output} is left from ${outcome.module}, which defines no module any more; run \`pnpm generate\``;
		case "current":
		case "removed":
		case "written":
			return undefined;
	}
}

// A refused module, or under --check a missing, stale or orphaned file: the command prints each problem and exits 1.
export class GenerateFailed extends Data.TaggedError("GenerateFailed")<{
	readonly problems: readonly string[];
	readonly report: GenerateReport;
}> {
	override readonly [Runtime.errorReported] = false;
}
