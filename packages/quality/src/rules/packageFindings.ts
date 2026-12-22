import { Deferred, Effect, Layer, Result } from "effect";
import { changeKeyCheck } from "#changeKeyCheck.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { Compiler } from "#compiler/service.ts";
import { DeclarationFiles } from "#declaration-files/service.ts";
import { projectsFor } from "#imports/projects.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import type { Finding, RuleInputs, SourceFile, TypeScriptProgram } from "#rule.ts";
import { boundaryCheck } from "#rules/effect/boundaryCheck.ts";
import { serviceParameterCheck } from "#rules/effect/serviceParameterCheck.ts";
import { typedCastCheck } from "#rules/suppressions/typedCastCheck.ts";
import { sourcesProgram } from "#typeScriptProgram.ts";

// While the port runs, a check names the compiler whose program it reads, and the walk builds only the programs its checks name.
export interface NativeCheck {
	readonly checks: (file: SourceFile) => boolean;
	readonly nativeFindings: (files: readonly SourceFile[], compiled: PackageProgram) => readonly Finding[];
}

export interface PackageCheck {
	readonly checks: (file: SourceFile) => boolean;
	readonly eachFile?: true;
	readonly findings: (files: readonly SourceFile[], typeScript: TypeScriptProgram) => readonly Finding[];
}

const CHECKS = [
	{ id: "boundaries/imported-change-keys", prepare: changeKeyCheck },
	{ id: "effect/boundary", prepare: boundaryCheck },
	{ id: "effect/service-parameters", prepare: serviceParameterCheck },
	{ id: "suppressions/no-double-cast", prepare: typedCastCheck },
] as const;

type CheckId = (typeof CHECKS)[number]["id"];

export const PACKAGE_CHECKS: ReadonlySet<string> = new Set(CHECKS.map(({ id }) => id));
type Prepared = ReturnType<(typeof CHECKS)[number]["prepare"]>;
type Checked = ReadonlyMap<CheckId, Result.Result<readonly Finding[], Effect.Error<Prepared>>>;

function messageOf(cause: unknown): string {
	return cause instanceof Error ? cause.message : String(cause);
}

function judged(id: CheckId, place: string, findings: () => readonly Finding[]) {
	return Effect.sync(findings).pipe(Effect.catchDefect((cause) => Effect.die(new Error(`${id} failed in ${place}: ${messageOf(cause)}`, { cause }))));
}

interface Selected<TCheck> {
	readonly check: TCheck;
	readonly files: readonly SourceFile[];
	readonly id: CheckId;
}

const boundFindings = Effect.fn("PackageChecks.boundFindings")(function* (
	root: string,
	{ directory, files }: { readonly directory: string; readonly files: readonly SourceFile[] },
	selected: readonly Selected<PackageCheck>[],
	projectOf: ReturnType<typeof projectsFor>,
) {
	if (selected.length === 0) {
		return [];
	}
	const typeScript = yield* sourcesProgram(
		root,
		files.filter((file) => selected.some((entry) => entry.files.includes(file))),
		projectOf,
	);
	return yield* Effect.forEach(selected, ({ check, files: chosen, id }) => {
		const batches = check.eachFile === true ? chosen.map((file) => ({ files: [file], place: file.path })) : [{ files: chosen, place: directory }];
		return Effect.map(
			Effect.forEach(batches, ({ files: batch, place }) => judged(id, place, () => check.findings(batch, typeScript))),
			(found) => [id, found.flat()] as const,
		);
	});
});

const nativeFindings = Effect.fn("PackageChecks.nativeFindings")(function* (
	root: string,
	directory: string,
	{ check, files, id }: Selected<NativeCheck>,
) {
	const compiler = yield* Compiler;
	const compiled = yield* compiler.packageProgram(root, directory, files);
	return [id, yield* judged(id, directory, () => check.nativeFindings(files, compiled))] as const;
}, Effect.scoped);

// One program per package serves every check and is dropped before the next package, so memory stays bounded by the largest package.
// The walk parses installed declarations into its own registry, not the run's memoized one, so they are released with it; later rules parse again the few they read.
const walk = Effect.fn("PackageChecks.walk")(function* (inputs: RuleInputs, ids: ReadonlySet<string>) {
	const prepared = yield* Effect.forEach(
		CHECKS.filter(({ id }) => ids.has(id)),
		({ id, prepare }) =>
			Effect.map(
				Effect.result<NativeCheck | PackageCheck, Effect.Error<Prepared>, Effect.Services<Prepared>>(prepare(inputs)),
				(result) => [id, result] as const,
			),
	);
	const ready = prepared.flatMap(([id, result]) => (Result.isSuccess(result) ? [[id, result.success] as const] : []));
	const packages = yield* workspacePackages(inputs);
	const groups = new Map<string, SourceFile[]>();
	for (const source of inputs.sources) {
		const directory = packageOf(packages, source.path)?.directory ?? ".";
		const files = groups.get(directory) ?? [];
		files.push(source);
		groups.set(directory, files);
	}
	const projectOf = projectsFor(inputs.root);
	const found = new Map<CheckId, Finding[]>(ready.map(([id]) => [id, []]));
	for (const [directory, files] of groups) {
		const selected = ready.map(([id, check]) => ({ check, files: files.filter(check.checks), id })).filter((entry) => entry.files.length > 0);
		const bound = selected.flatMap(({ check, ...entry }) => ("findings" in check ? [{ ...entry, check }] : []));
		const native = selected.flatMap(({ check, ...entry }) => ("nativeFindings" in check ? [{ ...entry, check }] : []));
		const findings = [
			...(yield* boundFindings(inputs.root, { directory, files }, bound, projectOf)),
			...(yield* Effect.forEach(native, (entry) => nativeFindings(inputs.root, directory, entry))),
		];
		for (const [id, reported] of findings) {
			found.get(id)?.push(...reported);
		}
	}
	const checked: Checked = new Map(
		prepared.map(([id, result]) => [id, Result.isSuccess(result) ? Result.succeed(found.get(id) ?? []) : Result.fail(result.failure)]),
	);
	return checked;
});

function walkPackages(inputs: RuleInputs, ids: ReadonlySet<string>) {
	return walk(inputs, ids).pipe(Effect.provide(Layer.fresh(DeclarationFiles.layer)));
}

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

export function packageFindings(inputs: RuleInputs, id: CheckId): Effect.Effect<readonly Finding[], unknown, Effect.Services<Walk>> {
	return Effect.suspend(() => {
		const walked = walks.get(inputs.sources);
		return walked === undefined ? walkPackages(inputs, new Set([id])) : Deferred.await(walked);
	}).pipe(Effect.flatMap((checked) => Effect.fromResult(checked.get(id) ?? Result.succeed([]))));
}
