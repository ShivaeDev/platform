import { Cause, Effect, Path } from "effect";
import type { CommandResult } from "@shivaedev/command/runCommand.ts";
import { configureRegistered } from "#adapters/rule.ts";
import { permitted, reported } from "#engine/unsafeFindings.ts";
import type { Findings, RegisteredRule, Rule, RuleInputs } from "#rule.ts";
import type { AnnotatedFiles } from "#testing/annotatedFiles.ts";
import { scanned } from "#testing/scanned.ts";

export interface RuleEngine {
	answer: CommandResult | undefined;
	findings: Findings | undefined;
	readonly root: string;
	shown?: AnnotatedFiles;
}

// The gate drops what adapters/ and test-support/ permit, so a checked rule reads the same findings.
function gated(findings: Findings): Findings {
	return findings.filter((finding) => !permitted(finding)).map(reported);
}

export function ruleChecks(engine: RuleEngine, tell: (line: string) => void) {
	return {
		check: Effect.fn("RuleStory.check")(function* <TInput>(
			rule: Rule<string, TInput>,
			options?: TInput,
			directory = ".",
			entries?: readonly string[],
		) {
			tell(options === undefined ? `quality checks ${rule.id}` : `quality checks ${rule.id} with ${JSON.stringify(options)}`);
			const configured = yield* Effect.orDie(configureRegistered(rule, options));
			if (configured._tag === "Invalid") {
				return yield* Effect.die(new Error(`${rule.id} refused its options: ${configured.issues.join("; ")}`));
			}
			const path = yield* Path.Path;
			const scannedInputs = yield* scanned(path.join(engine.root, directory));
			const inputs: RuleInputs = entries === undefined ? scannedInputs : { ...scannedInputs, entries };
			engine.findings = gated(yield* configured.check(inputs));
			return engine.findings;
		}),
		optionIssues: Effect.fn("RuleStory.optionIssues")(function* (rule: RegisteredRule, options: unknown) {
			tell(`quality configures ${rule.id} with ${JSON.stringify(options)}`);
			const configured = yield* Effect.orDie(configureRegistered(rule, options));
			return configured._tag === "Invalid" ? configured.issues : [];
		}),
		refusal: Effect.fn("RuleStory.refusal")(function* <TInput>(rule: Rule<string, TInput>, entries: readonly string[] = []) {
			tell(`quality checks ${rule.id}${entries.length === 0 ? "" : ` with the entries ${entries.join(", ")}`}`);
			const configured = yield* Effect.orDie(configureRegistered(rule, undefined));
			if (configured._tag === "Invalid") {
				return yield* Effect.die(new Error(`${rule.id} refused its options: ${configured.issues.join("; ")}`));
			}
			const inputs = yield* scanned(engine.root);
			return yield* Effect.match(Effect.sandbox(configured.check({ ...inputs, entries })), { onFailure: Cause.pretty, onSuccess: () => "none" });
		}),
	};
}
