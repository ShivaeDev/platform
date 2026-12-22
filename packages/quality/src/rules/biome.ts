import { Effect } from "effect";
import { evidenceIn, liftedDiagnostics } from "#biome/adapterEvidence.ts";
import { fileExclusions } from "#biome/exceptionConfig.ts";
import { biomeReport, type Diagnostic, FAILING } from "#biome/report.ts";
import { PRESET, rootConfig } from "#biome/rootConfig.ts";
import { needsScanner, withoutScanner } from "#biome/scannerRules.ts";
import { withoutEntryPointImports } from "#biome/withoutEntryPointImports.ts";
import type { ExceptionDeclaration } from "#exceptions/declaration.ts";
import { defineRule, type Finding, type Rule, type RuleInputs } from "#rule.ts";

function messageOf(diagnostic: Diagnostic): string {
	if (diagnostic.category === "lint/correctness/noProcessGlobal") {
		return "Uses the process global. In Effect code, use an adapters/ module with explicit imports that exposes Effect values: import process from node:process there. Read environment variables with Config instead of process.env, including in adapters/.";
	}
	if (diagnostic.category === "lint/correctness/noComponentHookFactories") {
		return `${diagnostic.message} Every call makes a new one, so React loses its state. Move it to module level and pass what it reads as props or arguments.`;
	}
	return diagnostic.category === "format" && diagnostic.message.startsWith("Formatter would have printed")
		? "Is not formatted. Run `quality fix`."
		: diagnostic.message;
}

function findingOf(diagnostic: Diagnostic): Finding {
	const line = diagnostic.location.start?.line ?? 0;
	return {
		file: diagnostic.location.path ?? ".",
		line: line > 0 ? line : undefined,
		message: messageOf(diagnostic),
		subject: diagnostic.category ?? "internal",
	};
}

export const failingFindings = Effect.fn("Biome.failingFindings")(function* (
	inputs: Pick<RuleInputs, "readText">,
	diagnostics: readonly Diagnostic[],
) {
	const failing = diagnostics.filter((diagnostic) => FAILING.has(diagnostic.severity));
	return (yield* withoutEntryPointImports(inputs, failing)).map(findingOf);
});

function excepted(exceptions: readonly ExceptionDeclaration[], diagnostic: Diagnostic): boolean {
	const path = diagnostic.location.path;
	return path !== undefined && exceptions.some((entry) => entry.rules.includes(`biome/${diagnostic.category}`) && entry.files.includes(path));
}

// An excepted diagnostic reaches the session at any severity, which drops it and judges each exception by whether one arrived.
const halfFindings = Effect.fn("Biome.halfFindings")(function* (
	inputs: Pick<RuleInputs, "exceptions" | "readText">,
	diagnostics: readonly Diagnostic[],
	scanned: boolean,
) {
	const reported = diagnostics.filter(
		(diagnostic) =>
			needsScanner(diagnostic.category) === scanned && (FAILING.has(diagnostic.severity) || excepted(inputs.exceptions ?? [], diagnostic)),
	);
	return (yield* withoutEntryPointImports(inputs, reported)).map(findingOf);
});

const presetFinding = Effect.fn("Biome.presetFinding")(function* (inputs: Pick<RuleInputs, "readText">) {
	const { extendsPreset, path } = yield* rootConfig(inputs.readText);
	return extendsPreset ? [] : [{ file: path, message: `Extend "${PRESET}" from the root Biome config.`, subject: "preset" }];
});

const reports = new WeakMap<RuleInputs["sources"], ReturnType<typeof biomeReport>>();

// Both halves of a full run read one pass of Biome: the half that asks first starts it, and the other waits for its report.
const reportOf = Effect.fn("Biome.reportOf")(function* ({ exceptions = [], nonEffectFolders, root, skippedHalves, sources }: RuleInputs) {
	const known = reports.get(sources);
	if (known !== undefined) {
		return yield* known;
	}
	const left = skippedHalves?.has("biome") === true ? withoutScanner : [];
	const report = yield* Effect.cached(biomeReport(root, ["check"], [...fileExclusions(exceptions), ...left], ["."], nonEffectFolders));
	reports.set(sources, report);
	return yield* report;
});

const bridge = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const [preset, report] = yield* Effect.all([presetFinding(inputs), reportOf(inputs)], { concurrency: "unbounded" });
			return [...preset, ...(yield* halfFindings(inputs, report.diagnostics, false))];
		}),
	deepHalf: {
		check: (inputs) =>
			Effect.gen(function* () {
				const [report, lifted] = yield* Effect.all([reportOf(inputs), liftedDiagnostics(inputs)], { concurrency: "unbounded" });
				const evidence = evidenceIn(report.diagnostics, lifted).map((diagnostic) => ({ ...findingOf(diagnostic), unsafe: true as const }));
				return [...(yield* halfFindings(inputs, report.diagnostics, true)), ...evidence];
			}),
		name: "scanner half",
	},
	description:
		"Biome's lint, format and assist findings under the shared preset, except undeclared-dependency findings for a piece that an application's entry point brings. The rules that need Biome's project scanner (its project and types domains) run as the scanner half, in CI and with `quality lint --full`; that half also runs the ambient-runtime and browser-io plugins over adapters/ without their folder exemption, as evidence for effect/adapter-bridges. `quality fix` applies Biome's lint fixes, unsafe ones included, its assist actions and formatting.",
	id: "biome",
	needs: "child-process",
	registrable: false,
});

export const biome: Rule<"biome", undefined> = { ...bridge, family: true };
