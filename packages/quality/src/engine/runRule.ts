import { basename, isAbsolute, relative } from "node:path";
import { Effect } from "effect";
import { inNonEffectFolder } from "#config/nonEffectFolders.ts";
import type { Violation } from "#engine/violation.ts";
import { SetupFailure } from "#failure.ts";
import { FilesystemFailure } from "#inventory/filesystem.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { ManifestFailure } from "#manifestInventory.ts";
import { messageOf } from "#messageOf.ts";
import type { Finding, Need, RuleCheck, RuleInputs, RuleServices } from "#rule.ts";

export interface ActiveRule {
	readonly check: RuleCheck;
	readonly deepHalf?: { readonly check: RuleCheck; readonly name: string };
	readonly depth: "deep" | "fast";
	readonly description: string;
	readonly family: boolean;
	readonly half?: "deep";
	readonly id: string;
	readonly needs?: Need;
	readonly registrable?: boolean;
}

// Registry and baseline entries match on the path, so every finding names its file the same way.
function repositoryPath(root: string, file: string): string {
	return posix(isAbsolute(file) ? relative(root, file) : file).replace(/^(?:\.\/)+/u, "");
}

function violationOf(rule: ActiveRule, root: string, finding: Finding): Violation {
	return {
		...finding,
		...(rule.half === "deep" ? { deep: true } : {}),
		file: repositoryPath(root, finding.file),
		rule: rule.family && finding.subject !== undefined ? `${rule.id}/${finding.subject}` : rule.id,
	};
}

function expectedFailure(rule: ActiveRule, root: string, cause: unknown): readonly Violation[] | undefined {
	if (cause instanceof ManifestFailure || cause instanceof FilesystemFailure) {
		const manifest = cause instanceof ManifestFailure || basename(cause.path) === "package.json";
		return [
			{
				file: repositoryPath(root, cause.path),
				message: cause.message,
				rule: manifest ? "manifests/valid" : rule.id,
			},
		];
	}
	return undefined;
}

export function runRule(rule: ActiveRule, inputs: RuleInputs): Effect.Effect<readonly Violation[], SetupFailure, RuleServices> {
	return Effect.suspend(() => rule.check(inputs)).pipe(
		Effect.map((findings) =>
			findings
				.filter(
					(finding) =>
						!(rule.id.startsWith("effect/") && inNonEffectFolder(repositoryPath(inputs.root, finding.file), inputs.nonEffectFolders ?? [])),
				)
				.map((finding) => violationOf(rule, inputs.root, finding)),
		),
		Effect.catch((cause) =>
			cause instanceof SetupFailure
				? Effect.fail(new SetupFailure({ cause, message: `rule ${rule.id} failed: ${cause.message}` }))
				: Effect.die(cause),
		),
		Effect.catchDefect((cause) => {
			const findings = expectedFailure(rule, inputs.root, cause);
			return findings === undefined ? Effect.die(new Error(`rule ${rule.id} failed: ${messageOf(cause)}`, { cause })) : Effect.succeed(findings);
		}),
	);
}
