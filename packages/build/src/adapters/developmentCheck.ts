import { Option } from "effect";
import type { EnvironmentModuleNode, Plugin, Rollup } from "vite";
import { takenBy } from "#adapters/bundleCheck.ts";
import { runNode } from "#adapters/runNode.ts";
import { projectFolder } from "#project.ts";
import { serverCodeIn } from "#serverCode.ts";

const DEFINE_MODULE = "@shivaedev/contract/defineModule.ts";
const OPERATION = "@shivaedev/contract/operation.ts";
const MARKERS = { defineModule: new Set([DEFINE_MODULE]), sql: new Set<string>() };

function importersOf(module: EnvironmentModuleNode | undefined): readonly string[] {
	const chain = new Set<EnvironmentModuleNode>();
	for (let each = module; each !== undefined && !chain.has(each); [each] = each.importers) {
		chain.add(each);
	}
	return [...chain].slice(1).map(({ file, url }) => file ?? url);
}

// The browser asks the dev server for one file at a time, so the first piece of server code it asks for fails, and Vite shows the
// failure over the page. A test runs server code in a browser's environment on purpose.
export function developmentCheck(): Plugin {
	let root = ".";
	return {
		apply: (_config, { command, mode }) => command === "serve" && mode !== "test",
		applyToEnvironment: (environment) => environment.config.consumer === "client",
		configResolved(resolved) {
			root = resolved.root;
		},
		name: "shivaedev:build-development-check",
		async transform(this: Rollup.TransformPluginContext, code, id) {
			const [file = id] = id.split("?");
			if (!(file.includes("/server/") || code.includes(DEFINE_MODULE) || code.includes(OPERATION))) {
				return;
			}
			const imports = this.parse(code).body.flatMap((statement) =>
				"source" in statement && statement.source ? [{ from: statement.source.value, names: takenBy(statement) }] : [],
			);
			const fromOperation = imports.filter(({ from }) => from === OPERATION).flatMap(({ names }) => names);
			const modules = new Map([[file, { builtin: false, fromOperation, imports: imports.map(({ from }) => from) }]]);
			let importers: readonly string[] = [];
			if (this.environment.mode === "dev") {
				// Vite transforms a file's imports before it records that file as their importer.
				await this.environment.waitForRequestsIdle(id);
				importers = importersOf(this.environment.moduleGraph.getModuleById(id));
			}
			let entry = file;
			for (const importer of importers) {
				modules.set(importer, { builtin: false, fromOperation: [], imports: [entry] });
				entry = importer;
			}
			const found = await runNode(serverCodeIn({ entries: [entry], modules }, MARKERS, await runNode(projectFolder(root))));
			if (Option.isSome(found)) {
				this.error(found.value);
			}
		},
	};
}
