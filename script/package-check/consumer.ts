import { basename, join } from "node:path";
import { Effect, FileSystem } from "effect";
import { declarationProblems } from "#package-check/adapters/declarationProblems.ts";
import { consumerDependencies } from "#package-check/consumerDependencies.ts";
import { checkEffectCopies } from "#package-check/effectCopies.ts";
import { blockedEntries, exportEntries, packedFiles } from "#package-check/exports.ts";
import { command, requireThat, writeJson } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";
import { checkRuntimeExports } from "#package-check/runtimeExports.ts";
import type { Scenario } from "#package-check/scenarios.ts";
import { writeFixtures } from "#package-check/writeFixtures.ts";

export const compilerOptions = {
	customConditions: ["source"],
	exactOptionalPropertyTypes: true,
	lib: ["ESNext", "DOM", "DOM.Iterable"],
	module: "ESNext",
	moduleResolution: "Bundler",
	noEmit: true,
	noUncheckedIndexedAccess: true,
	resolveJsonModule: true,
	skipLibCheck: true,
	strict: true,
	target: "ESNext",
	types: ["node"],
	verbatimModuleSyntax: true,
};

export interface Consumer {
	readonly directory: string;
	readonly pkg: Package;
	readonly scenario?: Scenario;
}

export const writeConsumer = Effect.fn("Packed.writeConsumer")(function* (
	root: string,
	packages: readonly Package[],
	{ directory: consumer, pkg, scenario }: Consumer,
) {
	const fs = yield* FileSystem.FileSystem;
	const imports = yield* writeFixtures(root, pkg, consumer, scenario?.fixtures);
	const dependencies = yield* consumerDependencies(pkg, packages, imports, scenario !== undefined);
	yield* writeJson(join(consumer, "package.json"), {
		dependencies,
		name: basename(consumer),
		private: true,
		type: "module",
	});
	yield* writeJson(join(consumer, "tsconfig.json"), { compilerOptions, include: ["*.ts"] });
	yield* writeJson(join(consumer, "tsconfig.nodenext.json"), {
		compilerOptions: { module: "NodeNext", moduleResolution: "NodeNext" },
		extends: "./tsconfig.json",
	});
	const packed = yield* packedFiles(pkg);
	const exported = exportEntries(pkg.manifest, packed);
	const entries =
		scenario === undefined ? exported : scenario.entries.map((key) => ({ json: false, specifier: `${pkg.manifest.name}${key.slice(1)}` }));
	for (const { specifier } of entries) {
		yield* requireThat(
			exported.some((entry) => entry.specifier === specifier),
			`${pkg.manifest.name}: scenario entry ${specifier} is not exported`,
		);
	}
	yield* fs.writeFileString(
		join(consumer, "entries.ts"),
		entries
			.map(
				(entry, i) => `import * as entry${i} from ${JSON.stringify(entry.specifier)}${entry.json ? ' with { type: "json" }' : ""};\nvoid entry${i};`,
			)
			.join("\n"),
	);
	return { blocked: scenario === undefined ? yield* blockedImports(pkg, packed) : [], entries, imports };
});

export const checkConsumer = Effect.fn("Packed.checkConsumer")(function* (
	{ directory: consumer, pkg, scenario }: Consumer,
	{ blocked, entries, imports }: Effect.Success<ReturnType<typeof writeConsumer>>,
	catalog: Readonly<Record<string, string>>,
) {
	yield* checkEffectCopies(consumer, catalog);
	if (scenario !== undefined) {
		yield* checkOptionalPeers(pkg, consumer, imports);
	}
	const problems = yield* declarationProblems(consumer);
	yield* requireThat(problems.length === 0, `${pkg.manifest.name}: ${problems.join("\n")}`);
	yield* checkRuntimeExports(consumer, entries, blocked);
	yield* runFixtures(consumer, scenario?.run ?? []);
});

const blockedImports = Effect.fn("Packed.blockedImports")(function* (pkg: Package, packed: ReadonlySet<string>) {
	const blocked = blockedEntries(pkg.manifest, packed);
	yield* requireThat(
		blocked.length > 0 || !Object.values(pkg.manifest.exports ?? {}).includes(null),
		`${pkg.manifest.name}: no packed module sits under a blocked export`,
	);
	return blocked;
});

const checkOptionalPeers = Effect.fn("Packed.checkOptionalPeers")(function* (pkg: Package, consumer: string, imports: ReadonlySet<string>) {
	const fs = yield* FileSystem.FileSystem;
	for (const [name, meta] of Object.entries(pkg.manifest.peerDependenciesMeta ?? {})) {
		if (meta.optional && !imports.has(name)) {
			yield* requireThat(
				!(yield* fs.exists(join(consumer, "node_modules", name))),
				`${pkg.manifest.name}: minimal consumer installed optional peer ${name}`,
			);
		}
	}
});

const runFixtures = Effect.fn("Packed.runFixtures")(function* (consumer: string, selected: readonly string[]) {
	const fs = yield* FileSystem.FileSystem;
	const runtime = (yield* fs.readDirectory(consumer)).filter((file) => file.startsWith("runtime-"));
	for (const file of new Set([...runtime, ...selected])) {
		yield* command(consumer, "node", [file]);
	}
});
