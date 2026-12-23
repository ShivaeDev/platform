import { join, relative } from "node:path";
import { Effect, FileSystem } from "effect";
import { builtinName } from "#adapters/builtinName.ts";
import { nodeResolution } from "#adapters/nodeResolution.ts";
import type { ModuleRequest } from "#compiler/resolveModules.ts";
import { Compiler } from "#compiler/service.ts";
import type { Endpoint } from "#imports/Endpoint.ts";
import { nameAt, packageNameOf } from "#imports/packageName.ts";
import { posix } from "#inventory/ignoreScope.ts";

const NODE_MODULES = "/node_modules/";

const QUERY = /\?.*$/u;

const LOCAL = /^[.#/]/u;

function external(specifier: string): Endpoint {
	return { kind: "external", package: packageNameOf(specifier), specifier: builtinName(specifier) ?? specifier };
}

function endpointAt(root: string, specifier: string, path: string): Endpoint {
	const installed = posix(path).lastIndexOf(NODE_MODULES);
	if (installed !== -1) {
		return { kind: "external", package: nameAt(posix(path).slice(installed + NODE_MODULES.length)), specifier };
	}
	const inRoot = posix(relative(root, path));
	return inRoot.startsWith("../") ? external(specifier) : { kind: "file", path: inRoot };
}

// What each import leads to, in the order asked. A package that is not found still has its name; a missing file of the repository leads nowhere, and the type checker reports it.
export const importTargets = Effect.fn("Imports.importTargets")(function* (directory: string, requests: readonly ModuleRequest[]) {
	const compiler = yield* Compiler;
	const files = yield* FileSystem.FileSystem;
	const root = yield* files.realPath(directory);
	const asked = requests.map(({ from, specifier }) => ({ from, specifier: specifier.replace(QUERY, "") }));
	const paths = yield* compiler.resolveModules(root, asked);
	return asked.map(({ from, specifier }, index): Endpoint | undefined => {
		// Node resolves a builtin to its bare name, which would read as a file of the repository.
		if (builtinName(specifier) !== undefined) {
			return external(specifier);
		}
		const path = paths[index] ?? nodeResolution(specifier, join(root, from));
		if (path !== undefined) {
			return endpointAt(root, specifier, path);
		}
		return LOCAL.test(specifier) ? undefined : external(specifier);
	});
});
