import { Effect } from "effect";
import { askNames, programFiles } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { contextCaptureCheck } from "#contextCaptureCheck.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import { messageOf } from "#messageOf.ts";
import type { Finding, RuleInputs, SourceFile } from "#rule.ts";
import { boundaryCheck } from "#rules/effect/boundaryCheck.ts";
import { serviceParameterCheck } from "#rules/effect/serviceParameterCheck.ts";
import type { PackageCheck } from "#rules/PackageCheck.ts";
import { typedCastCheck } from "#rules/suppressions/typedCastCheck.ts";
import { serviceModelCheck } from "#serviceModelCheck.ts";

const CHECKS = [
	{ id: "effect/boundary", prepare: boundaryCheck },
	{ id: "effect/context-capture", prepare: contextCaptureCheck },
	{ id: "effect/service-model", prepare: serviceModelCheck },
	{ id: "effect/service-parameters", prepare: serviceParameterCheck },
	{ id: "suppressions/no-double-cast", prepare: typedCastCheck },
] as const;

// These read few names, so asking for every name of a package first costs more than it saves.
const READ_FEW_NAMES: ReadonlySet<string> = new Set(["effect/context-capture", "effect/service-model"]);

export type CheckId = (typeof CHECKS)[number]["id"];
export type Checked = ReadonlyMap<CheckId, readonly Finding[]>;

export const PACKAGE_CHECKS: ReadonlySet<string> = new Set(CHECKS.map(({ id }) => id));

interface Selected {
	readonly check: PackageCheck;
	readonly files: readonly SourceFile[];
	readonly id: CheckId;
}

// One program per package serves every check and is dropped before the next package, so memory stays bounded by the largest package.
const checkPackage = Effect.fn("PackageChecks.checkPackage")(function* (root: string, directory: string, selected: readonly Selected[]) {
	const compiler = yield* Compiler;
	const wanted = [...new Set(selected.flatMap(({ files }) => files))];
	const compiled = yield* compiler.packageProgram(root, directory, wanted);
	const read = programFiles(compiled, root, wanted);
	if (selected.some(({ id }) => !READ_FEW_NAMES.has(id))) {
		askNames(compiled, read);
	}
	return yield* Effect.forEach(selected, ({ check, files, id }) => {
		const paths = new Set(files.map((file) => file.path));
		return Effect.sync(() => ({
			found: check.findings(
				read.filter((file) => paths.has(file.path)),
				compiled,
			),
			id,
		})).pipe(Effect.catchDefect((cause) => Effect.die(new Error(`${id} failed in ${directory}: ${messageOf(cause)}`, { cause }))));
	});
}, Effect.scoped);

export type PackageGroups = ReadonlyMap<string, readonly SourceFile[]>;

export interface Found {
	readonly directory: string;
	readonly found: readonly Finding[];
	readonly id: CheckId;
}

export const packageGroups = Effect.fn("PackageChecks.packageGroups")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	return Map.groupBy(inputs.sources, (source) => packageOf(packages, source.path)?.directory ?? ".");
});

export const walkGroups = Effect.fn("PackageChecks.walkGroups")(function* (inputs: RuleInputs, ids: ReadonlySet<string>, groups: PackageGroups) {
	const checks: Omit<Selected, "files">[] = [];
	for (const { id, prepare } of CHECKS.filter((check) => ids.has(check.id))) {
		checks.push({ check: yield* prepare(inputs), id });
	}
	const walked: Found[] = [];
	for (const [directory, files] of groups) {
		const selected = checks.map((entry) => ({ ...entry, files: files.filter(entry.check.checks) })).filter((entry) => entry.files.length > 0);
		for (const { found, id } of selected.length === 0 ? [] : yield* checkPackage(inputs.root, directory, selected)) {
			walked.push({ directory, found, id });
		}
	}
	return walked;
});

export function byCheck(walked: readonly Found[]): Checked {
	return new Map([...Map.groupBy(walked, ({ id }) => id)].map(([id, found]) => [id, found.flatMap((entry) => entry.found)]));
}

export const walkPackages = Effect.fn("PackageChecks.walkPackages")(function* (inputs: RuleInputs, ids: ReadonlySet<string>) {
	return byCheck(yield* walkGroups(inputs, ids, yield* packageGroups(inputs)));
});
