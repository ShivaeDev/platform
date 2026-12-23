import { posix } from "node:path";
import { Effect } from "effect";
import { isTooling } from "#imports/isTooling.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { moduleRoot } from "#naming/moduleRoot.ts";
import type { Finding, RuleInputs } from "#rule.ts";

export type Runtime = "client" | "server" | "shared";

interface Owner {
	readonly declared: unknown;
	readonly directory: string;
	readonly executable: boolean;
	readonly folders: readonly string[];
}

function isRuntime(value: unknown): value is "client" | "server" {
	return value === "client" || value === "server";
}

const ownerOf = Effect.fn("Imports.ownerOf")(function* (inputs: RuleInputs, directory: string) {
	const manifest = yield* readPackageManifest(inputs.readText, posix.join(directory, "package.json"));
	const folders = ["client", "server"].filter((folder) => {
		const path = `${posix.join(directory, "src", folder)}/`;
		return inputs.files.some((file) => file.startsWith(path));
	});
	return { declared: manifest?.quality?.runtime, directory, executable: manifest?.bin !== undefined, folders };
});

function problem({ declared, folders }: Owner): string | undefined {
	if (declared === undefined) {
		return undefined;
	}
	if (!isRuntime(declared)) {
		return `"quality.runtime" is ${JSON.stringify(declared)}. Declare "client" or "server" for a package whose code runs in one runtime, or remove the field and use src/client/ and src/server/.`;
	}
	return folders.length === 0
		? undefined
		: `"quality.runtime" declares the whole package ${declared} code, but it also has ${folders.map((folder) => `src/${folder}/`).join(" and ")}. Keep one convention: remove the declaration and classify code by runtime folders, or move the code out of the runtime folders.`;
}

function folderRuntime(source: string): Runtime {
	const module = moduleRoot(source);
	const local = module === undefined ? source : `src/${posix.relative(module, source)}`;
	if (local.startsWith("src/client/")) {
		return "client";
	}
	return local.startsWith("src/server/") ? "server" : "shared";
}

function classify({ declared, directory, executable, folders }: Owner, path: string): Runtime | undefined {
	if (isTooling(directory, path)) {
		return "server";
	}
	if (folders.length > 0) {
		return folderRuntime(posix.relative(directory, path));
	}
	const whole = isRuntime(declared) ? declared : undefined;
	return whole ?? (executable ? "server" : undefined);
}

export const runtimes = Effect.fn("Imports.runtimes")(function* (inputs: RuleInputs, packages: readonly WorkspacePackage[]) {
	const owners = yield* Effect.forEach([".", ...packages.map(({ directory }) => directory)], (directory) => ownerOf(inputs, directory));
	const known = new Map(owners.map((owner) => [owner.directory, owner]));
	const problems = owners.flatMap((owner): readonly Finding[] => {
		const message = problem(owner);
		return message === undefined ? [] : [{ file: posix.join(owner.directory, "package.json"), line: 1, message, subject: "quality.runtime" }];
	});
	return {
		problems,
		runtimeOf: (path: string) => {
			const owner = known.get(packageOf(packages, path)?.directory ?? ".");
			return owner === undefined ? undefined : classify(owner, path);
		},
	};
});
