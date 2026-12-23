import { posix } from "node:path";
import { Effect, Predicate } from "effect";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs } from "#rule.ts";

const SPECIFIER = /^(?<name>(?:@[^/]+\/)?[^/]+)\/(?<path>.+)$/u;

function targetOf(exports: unknown, entry: string): unknown {
	if (exports === undefined) {
		return entry;
	}
	return Predicate.hasProperty(exports, entry) ? exports[entry] : undefined;
}

export const resolvePackage = Effect.fn("Biome.resolvePackage")(function* (readText: RuleInputs["readText"], specifier: string) {
	const { name, path } = SPECIFIER.exec(specifier)?.groups ?? {};
	if (name === undefined || path === undefined) {
		return undefined;
	}
	const directory = posix.join("node_modules", name);
	const manifest = yield* readPackageManifest(readText, posix.join(directory, "package.json"));
	const target = manifest === undefined ? undefined : targetOf(manifest.exports, `./${path}`);
	return Predicate.isString(target) && target.startsWith("./") ? posix.join(directory, target) : undefined;
});
