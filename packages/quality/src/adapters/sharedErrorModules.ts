import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import ts from "typescript";
import errorsPackage from "@shivaedev/errors/package.json" with { type: "json" };
import { Compiler } from "#compiler/service.ts";
import { exportTargets } from "#imports/packageExports.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs } from "#rule.ts";

export interface SharedErrorModule {
	readonly file: string;
	readonly specifier: string;
}

function targetFiles(directory: string, target: string): readonly string[] {
	const [prefix = "", suffix] = target.split("*");
	if (suffix === undefined) {
		return [join(directory, target)];
	}
	return ts.sys.readDirectory(directory, [".ts", ".js", ".mts", ".cts"], ["node_modules"], ["**/*"]).filter((path) => {
		const local = `./${relative(directory, path).replaceAll("\\", "/")}`;
		return local.startsWith(prefix) && local.endsWith(suffix);
	});
}

function moduleSpecifiers(directory: string, exports: object): readonly string[] {
	const specifiers = new Set<string>();
	for (const [key, value] of Object.entries(exports)) {
		for (const target of exportTargets(value)) {
			const [prefix = "", suffix] = target.split("*");
			for (const path of targetFiles(directory, target)) {
				const local = `./${relative(directory, path).replaceAll("\\", "/")}`;
				const subpath = suffix === undefined ? key : key.replace("*", local.slice(prefix.length, local.length - suffix.length));
				specifiers.add(`${errorsPackage.name}${subpath === "." ? "" : subpath.slice(1)}`);
			}
		}
	}
	return [...specifiers];
}

const PACKAGE = `${errorsPackage.name}/package.json`;

export const sharedErrorModules = Effect.fn("SharedErrors.sharedErrorModules")(function* (inputs: Pick<RuleInputs, "readText" | "root" | "sources">) {
	const compiler = yield* Compiler;
	const manifests = new Map<string, string>();
	const installed = yield* compiler.resolveModules(
		inputs.root,
		inputs.sources.map(({ path }) => ({ from: path, specifier: PACKAGE })),
	);
	for (const [index, { path }] of inputs.sources.entries()) {
		const manifest = installed[index];
		if (manifest !== undefined) {
			manifests.set(manifest, path);
		}
	}
	if (manifests.size === 0) {
		manifests.set(createRequire(import.meta.url).resolve(PACKAGE), relative(inputs.root, fileURLToPath(import.meta.url)));
	}
	const modules = new Map<string, SharedErrorModule>();
	for (const [manifestPath, from] of manifests) {
		const manifest = yield* readPackageManifest(inputs.readText, relative(inputs.root, manifestPath));
		const exports = manifest?.exports;
		if (typeof exports !== "object" || exports === null || Array.isArray(exports)) {
			continue;
		}
		const specifiers = moduleSpecifiers(dirname(manifestPath), exports);
		const files = yield* compiler.resolveModules(
			inputs.root,
			specifiers.map((specifier) => ({ from, specifier })),
		);
		for (const [index, specifier] of specifiers.entries()) {
			const file = files[index];
			if (file !== undefined && /\.[cm]?tsx?$/u.test(file)) {
				modules.set(file, { file, specifier });
			}
		}
	}
	return [...modules.values()];
});
