import { isBuiltin } from "node:module";
import { Option } from "effect";
import type { Plugin, Rollup } from "vite";
import { runNode } from "#adapters/runNode.ts";
import { projectFolder } from "#project.ts";
import { type BundleGraph, type BundleModule, serverCodeIn } from "#serverCode.ts";

const BROWSER_EXTERNAL = "__vite-browser-external:";
// Contract itself imports it as #operation.ts.
const OPERATION = /[#/]operation\.[jt]s$/u;

type Statement = ReturnType<Rollup.PluginContext["parse"]>["body"][number];
type ExportName = Extract<Statement, { type: "ExportNamedDeclaration" }>["specifiers"][number]["local"];

function nameOf(name: ExportName): string {
	return name.type === "Literal" ? name.value : name.name;
}

const QUERY_AND_COMMAND: readonly string[] = ["query", "command"];

function takenBy(statement: Statement): readonly string[] {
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

// What a module's code takes from operation.ts. A namespace import or a re-export of everything takes both names, and a dynamic import or a
// require() names it in no statement, so nothing tells what it takes.
export function takenFromOperation({ body }: ReturnType<Rollup.PluginContext["parse"]>): readonly string[] | undefined {
	const naming = body.filter((statement) => "source" in statement && statement.source && OPERATION.test(statement.source.value));
	return naming.length === 0 ? undefined : naming.flatMap(takenBy);
}

function graphOf(context: Rollup.PluginContext): BundleGraph {
	const found = [...context.getModuleIds()].flatMap((id) => context.getModuleInfo(id) ?? []);
	const modules = found.map((info): readonly [string, BundleModule] => [
		info.id,
		{
			builtin: isBuiltin(info.id.replace(BROWSER_EXTERNAL, "")),
			imports: [...info.importedIds, ...info.dynamicallyImportedIds],
			taken: info.code !== null && info.importedIds.some((each) => OPERATION.test(each)) ? takenFromOperation(context.parse(info.code)) : undefined,
		},
	]);
	return { entries: found.filter(({ isEntry }) => isEntry).map(({ id }) => id), modules: new Map(modules) };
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
			const found = await runNode(serverCodeIn(graphOf(this), project));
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
