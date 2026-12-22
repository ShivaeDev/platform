import { posix } from "node:path";
import { isExportDeclaration, isImportDeclaration, isNamedExports, isNamedImports, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { importSites, lineOf } from "#imports/importSites.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { DEPENDENCY_FIELDS, dependencyNames, isApplication } from "#manifests/entryPoints.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Finding, RuleInputs } from "#rule.ts";

type Message = (names: readonly string[]) => string | undefined;

interface Replacement {
	readonly dependency?: string;
	readonly message: Message;
	readonly specifier: string;
}

const BARREL = "@effect/platform-node";

function barrel(names: readonly string[]): string {
	const modules = names.map((name) => `\`import * as ${name} from "${BARREL}/${name}"\``);
	return `The ${BARREL} barrel loads optional integrations such as redis. Import module subpaths instead: ${modules.length > 0 ? modules.join("; ") : `\`import * as NodeServices from "${BARREL}/NodeServices"\` (choose the module you use)`}.`;
}

function named(name: string, message: string): Message {
	return (names) => (names.includes(name) ? message : undefined);
}

// The values a statement takes from the module by name; a namespace, a default or an import() names none.
function valueNames(statement: Node): readonly string[] {
	const clause = isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
	const bindings = isExportDeclaration(statement) ? statement.exportClause : clause;
	return bindings !== undefined && (isNamedImports(bindings) || isNamedExports(bindings))
		? bindings.elements.filter((element) => !element.isTypeOnly).map((element) => (element.propertyName ?? element.name).text)
		: [];
}

const REPLACEMENTS: readonly Replacement[] = [
	{ message: barrel, specifier: BARREL },
	{
		dependency: "@shivaedev/react",
		message: named(
			"RouterProvider",
			"TanStack Router's RouterProvider does not tell useFirstSettled when the first route has rendered, so a first screen it holds is revealed onto loading states. Mount the react package's provider instead, which takes the same props: `import { RouterProvider } from \"@shivaedev/react/RouterProvider.ts\"`.",
		),
		specifier: "@tanstack/react-router",
	},
];

const MAY_REPLACE = /@effect\/platform-node|@tanstack\/react-router/u;

function fileFindings(file: string, tree: Tree, dependsOn: (name: string) => boolean): readonly Finding[] {
	return importSites(tree).flatMap(({ kind, node, specifier, type }) => {
		const replacement = REPLACEMENTS.find((candidate) => candidate.specifier === specifier);
		if (kind !== "import" || type || replacement === undefined || (replacement.dependency !== undefined && !dependsOn(replacement.dependency))) {
			return [];
		}
		const message = replacement.message(valueNames(node.parent));
		return message === undefined ? [] : [{ file, line: lineOf(tree, node), message, subject: replacement.specifier }];
	});
}

// An application gets every framework piece through the platform shell, so it depends on each of them.
function dependencies(manifest: unknown): (name: string) => boolean {
	return (name) => isApplication(manifest) || DEPENDENCY_FIELDS.some((field) => dependencyNames(manifest, field).includes(name));
}

export const replacementImports = Effect.fn("Imports.replacementImports")(function* (inputs: RuleInputs, packages: readonly WorkspacePackage[]) {
	const owners = [...packages, { directory: ".", name: "." }];
	const manifests = new Map(
		yield* Effect.forEach(owners, (owner) =>
			Effect.map(
				readPackageManifest(inputs.readText, posix.join(owner.directory, "package.json")),
				(manifest) => [owner.directory, manifest] as const,
			),
		),
	);
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter((file) => !isTestCode(file.path) && MAY_REPLACE.test(file.text)));
	return [...trees].flatMap(([{ path }, tree]) => fileFindings(path, tree, dependencies(manifests.get(packageOf(packages, path)?.directory ?? "."))));
});
