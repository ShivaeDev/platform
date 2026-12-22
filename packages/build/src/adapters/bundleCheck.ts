import { isBuiltin } from "node:module";
import { Option } from "effect";
import type { Plugin, Rollup } from "vite";
import { bundleMarkers } from "#adapters/bundleMarkers.ts";
import { runNode } from "#adapters/runNode.ts";
import { projectFolder } from "#project.ts";
import { type BundleGraph, type BundleModule, serverCodeIn } from "#serverCode.ts";

const BROWSER_EXTERNAL = "__vite-browser-external:";

type Statement = ReturnType<Rollup.PluginContext["parse"]>["body"][number];
type ExportName = Extract<Statement, { type: "ExportNamedDeclaration" }>["specifiers"][number]["local"];

function nameOf(name: ExportName): string {
	return name.type === "Literal" ? name.value : name.name;
}

const QUERY_AND_COMMAND: readonly string[] = ["query", "command"];

export function takenBy(statement: Statement): readonly string[] {
	switch (statement.type) {
		case "ImportDeclaration":
			return statement.specifiers.flatMap((specifier) => {
				if (specifier.type === "ImportNamespaceSpecifier") {
					return QUERY_AND_COMMAND;
				}
				return [specifier.type === "ImportSpecifier" ? nameOf(specifier.imported) : "default"];
			});
		case "ExportNamedDeclaration":
			return statement.specifiers.map((specifier) => nameOf(specifier.local));
		case "ExportAllDeclaration":
			return QUERY_AND_COMMAND;
		default:
			return [];
	}
}

// Read from the module's code as the bundler holds it. A namespace import, a dynamic import or a re-export of everything takes
// both names, and so does a module whose code names operation.ts in no statement, such as a require(), since the check cannot
// tell what it takes.
async function namesFromOperation(context: Rollup.PluginContext, info: Rollup.ModuleInfo, operation: ReadonlySet<string>) {
	const dynamic = info.dynamicallyImportedIds.some((id) => operation.has(id)) ? QUERY_AND_COMMAND : [];
	if (!info.importedIds.some((id) => operation.has(id))) {
		return dynamic;
	}
	const statements = info.code === null ? [] : context.parse(info.code).body;
	const taken = await Promise.all(
		statements.map(async (statement) => {
			const source = "source" in statement ? statement.source : null;
			const resolved = source === null ? undefined : (await context.resolve(source.value, info.id))?.id;
			if (resolved === undefined || !operation.has(resolved)) {
				return Option.none<readonly string[]>();
			}
			return Option.some(takenBy(statement));
		}),
	);
	const naming = taken.filter(Option.isSome).map(({ value }) => value);
	return naming.length === 0 ? QUERY_AND_COMMAND : [...dynamic, ...naming.flat()];
}

async function graphOf(context: Rollup.PluginContext, operation: ReadonlySet<string>): Promise<BundleGraph> {
	const modules = new Map<string, BundleModule>();
	const entries: string[] = [];
	for (const id of context.getModuleIds()) {
		const info = context.getModuleInfo(id);
		if (info === null) {
			continue;
		}
		if (info.isEntry) {
			entries.push(id);
		}
		const bare = id.startsWith(BROWSER_EXTERNAL) ? id.slice(BROWSER_EXTERNAL.length) : id;
		modules.set(id, {
			builtin: isBuiltin(bare),
			fromOperation: await namesFromOperation(context, info, operation),
			imports: [...info.importedIds, ...info.dynamicallyImportedIds],
		});
	}
	return { entries, modules };
}

export function bundleCheck(): Plugin {
	let root = ".";
	return {
		apply: "build",
		applyToEnvironment: (environment) => environment.config.consumer === "client",
		async buildEnd(this: Rollup.PluginContext, error) {
			if (error !== undefined) {
				return;
			}
			const project = await runNode(projectFolder(root));
			const { markers, operation } = await bundleMarkers(this, root);
			const graph = await graphOf(this, operation);
			const found = await runNode(serverCodeIn(graph, markers, project));
			if (Option.isSome(found)) {
				this.error(found.value);
			}
		},
		configResolved(resolved) {
			root = resolved.root;
		},
		name: "shivaedev:build-bundle-check",
	};
}
