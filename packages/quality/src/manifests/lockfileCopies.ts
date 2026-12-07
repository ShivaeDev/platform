import { Data, Result, Schema, SchemaIssue } from "effect";
import { Yaml } from "effect/encoding";
import { directDependencies, edge, Lockfile, reachedSnapshots, resolution } from "#manifests/lockfileGraph.ts";
import { describeIssue } from "#standardSchema.ts";

export class LockfileFailure extends Data.TaggedError("LockfileFailure")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}

export interface ResolvedCopy {
	readonly through: readonly string[];
	readonly version: string;
}

export interface DuplicateCopies {
	readonly copies: readonly ResolvedCopy[];
	readonly name: string;
}

const formatIssue = SchemaIssue.makeFormatterStandardSchemaV1();

function failure(path: string, problem: string, cause?: unknown): LockfileFailure {
	return new LockfileFailure({ cause, message: `${path}: ${problem}` });
}

function versionParts(version: string): readonly (number | string)[] {
	return version.split(/[.+-]/u).map((part) => (/^\d+$/u.test(part) ? Number(part) : part));
}

function compareVersions(left: string, right: string): number {
	const a = versionParts(left);
	const b = versionParts(right);
	for (const [index, part] of a.entries()) {
		const other = b[index];
		if (other === undefined) {
			return 1;
		}
		if (part !== other) {
			return typeof part === "number" && typeof other === "number" ? part - other : String(part).localeCompare(String(other));
		}
	}
	return a.length - b.length;
}

function duplicates(lockfile: Lockfile, importer: string, scope: string): readonly DuplicateCopies[] {
	const copies = new Map<string, Map<string, Set<string>>>();
	for (const [name, version] of directDependencies(lockfile, importer, true)) {
		for (const reached of reachedSnapshots(lockfile, edge(importer, name, version))) {
			const resolved = resolution(reached);
			if (!resolved.name.startsWith(scope)) {
				continue;
			}
			const versions = copies.get(resolved.name) ?? new Map<string, Set<string>>();
			versions.set(resolved.version, (versions.get(resolved.version) ?? new Set<string>()).add(name));
			copies.set(resolved.name, versions);
		}
	}
	return [...copies.entries()]
		.filter(([, versions]) => versions.size > 1)
		.map(([name, versions]) => ({
			copies: [...versions.entries()]
				.map(([version, through]) => ({ through: [...through].toSorted((left, right) => left.localeCompare(right)), version }))
				.toSorted((left, right) => compareVersions(left.version, right.version)),
			name,
		}))
		.toSorted((left, right) => left.name.localeCompare(right.name));
}

// pnpm writes the package manager's own lockfile as a first document and the project's as the last.
export function duplicateCopies(
	path: string,
	text: string,
	importer: string,
	scope: string,
): Result.Result<readonly DuplicateCopies[], LockfileFailure> {
	return Result.gen(function* () {
		const documents = yield* Result.mapError(Yaml.parseAll(text), (error) => failure(path, error.message, error));
		const lockfile = yield* Result.mapError(Schema.decodeUnknownResult(Lockfile, { errors: "all" })(documents.at(-1) ?? null), (error) =>
			failure(path, `expected pnpm's lockfile layout (${formatIssue(error.issue).issues.map(describeIssue).join("; ")})`, error),
		);
		return lockfile === null ? [] : duplicates(lockfile, importer, scope);
	});
}

function listed(items: readonly string[]): string {
	return items.length === 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1) ?? ""}`;
}

export function describeCopies(lockPath: string, { copies, name }: DuplicateCopies): string {
	const versions = copies.map(({ through, version }) => `${version} through ${listed(through.map((entry) => `"${entry}"`))}`);
	return `${lockPath} resolves "${name}" at ${listed(versions)}, so the application loads one copy of it per version and their classes fail each other's instanceof checks. Move the dependencies that bring an older copy to the release that brings ${copies.at(-1)?.version ?? ""}, or remove the ones platform already brings, so one version of "${name}" resolves.`;
}
