import { Deferred, Effect } from "effect";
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

const READ_FEW_NAMES: ReadonlySet<string> = new Set(["effect/context-capture", "effect/service-model"]);

type CheckId = (typeof CHECKS)[number]["id"];
type Checked = ReadonlyMap<CheckId, readonly Finding[]>;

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

const walkPackages = Effect.fn("PackageChecks.walkPackages")(function* (inputs: RuleInputs, ids: ReadonlySet<string>) {
	const packages = yield* workspacePackages(inputs);
	const groups = Map.groupBy(inputs.sources, (source) => packageOf(packages, source.path)?.directory ?? ".");
	const checks: Omit<Selected, "files">[] = [];
	for (const { id, prepare } of CHECKS.filter((check) => ids.has(check.id))) {
		checks.push({ check: yield* prepare(inputs), id });
	}
	const checked = new Map<CheckId, Finding[]>(checks.map(({ id }) => [id, []]));
	for (const [directory, files] of groups) {
		const selected = checks.map((entry) => ({ ...entry, files: files.filter(entry.check.checks) })).filter((entry) => entry.files.length > 0);
		for (const { found, id } of selected.length === 0 ? [] : yield* checkPackage(inputs.root, directory, selected)) {
			checked.get(id)?.push(...found);
		}
	}
	return checked satisfies Checked;
});

type Walk = ReturnType<typeof walkPackages>;
const walks = new WeakMap<readonly SourceFile[], Deferred.Deferred<Checked, Effect.Error<Walk>>>();

// A run walks the packages once for the checks of its active rules. Those rules wait for the walk outside the rule pool, and the run decides when the walk itself runs.
export function withPackageWalk<TValue, TError, TServices>(
	inputs: RuleInputs,
	ids: ReadonlySet<string>,
	use: (walked: Effect.Effect<void, never, Effect.Services<Walk>>) => Effect.Effect<TValue, TError, TServices>,
): Effect.Effect<TValue, TError, TServices> {
	return Effect.acquireUseRelease(
		Effect.sync(() => {
			const walked = Deferred.makeUnsafe<Checked, Effect.Error<Walk>>();
			walks.set(inputs.sources, walked);
			return walked;
		}),
		(walked) => use(Effect.asVoid(Deferred.into(walkPackages(inputs, ids), walked))),
		() => Effect.sync(() => walks.delete(inputs.sources)),
	);
}

export function packageFindings(inputs: RuleInputs, id: CheckId): Effect.Effect<readonly Finding[], Effect.Error<Walk>, Effect.Services<Walk>> {
	return Effect.suspend(() => {
		const walked = walks.get(inputs.sources);
		return walked === undefined ? walkPackages(inputs, new Set([id])) : Deferred.await(walked);
	}).pipe(Effect.map((checked) => checked.get(id) ?? []));
}
