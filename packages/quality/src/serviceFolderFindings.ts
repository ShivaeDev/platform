import { posix } from "node:path";
import { Effect } from "effect";
import {
	type CallExpression,
	isExportAssignment,
	isExportDeclaration,
	isIdentifier,
	isInterfaceDeclaration,
	isNamedExports,
	isTypeAliasDeclaration,
	isVariableStatement,
	NodeFlags,
	type Statement,
	type SourceFile as Tree,
} from "typescript/ast";
import { isExported } from "#compiler/nodes.ts";
import { Compiler } from "#compiler/service.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { unwrapped } from "#rules/stories/syntax.ts";
import { DEFINE_SERVICE, directServiceDefinitions } from "#serviceAssemblySyntax.ts";

// A folder of test helpers may mirror the path of the service it helps to test.
const SERVICE_FOLDER = /^(?!(?:.*\/)?test-support\/)(?<folder>(?:.*\/)?services\/[^/]+)\//u;

function runtimeReexport(node: Statement): boolean {
	if (!isExportDeclaration(node) || node.isTypeOnly) {
		return false;
	}
	const clause = node.exportClause;
	return clause === undefined || !isNamedExports(clause) || clause.elements.length === 0 || clause.elements.some((item) => !item.isTypeOnly);
}

function exportsOnly(tree: Tree, definitions: readonly CallExpression[]): boolean {
	const [statement, ...others] = tree.statements.filter(
		(candidate) => isExported(candidate) && !isInterfaceDeclaration(candidate) && !isTypeAliasDeclaration(candidate),
	);
	if (statement === undefined || others.length > 0 || definitions.length !== 1 || !isVariableStatement(statement)) {
		return false;
	}
	const { declarations, flags } = statement.declarationList;
	const [declaration] = declarations;
	return (
		(flags & NodeFlags.Const) !== 0
		&& declarations.length === 1
		&& declaration?.initializer !== undefined
		&& isIdentifier(declaration.name)
		&& definitions[0] === unwrapped(declaration.initializer)
		&& !tree.statements.some((node) => isExportAssignment(node) || runtimeReexport(node))
	);
}

export const serviceFolderFindings = Effect.fn("ServiceFolders.serviceFolderFindings")(function* ({ files, sources }: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(
		sources.filter(({ path, text }) => posix.basename(path) === "service.ts" || text.includes(DEFINE_SERVICE)),
	);
	const read = [...trees].map(([{ path }, tree]) => ({ definitions: directServiceDefinitions(tree), folder: posix.dirname(path), path, tree }));
	const defining = read.filter(({ definitions }) => definitions.length > 0);
	const present = new Set(files);
	const folders = new Set([...files.flatMap((file) => SERVICE_FOLDER.exec(file)?.groups?.folder ?? []), ...defining.map(({ folder }) => folder)]);
	return [
		...defining
			.filter(({ folder, path }) => posix.basename(path) !== "service.ts" && present.has(`${folder}/service.ts`))
			.map(
				({ path }): Finding => ({
					file: path,
					message:
						"Give each service its own folder and move this declaration to its service.ts. Keep that service's operations in focused sibling files.",
				}),
			),
		...[...folders]
			.filter((folder) => !present.has(`${folder}/service.ts`))
			.map(
				(folder): Finding => ({
					file: folder,
					message: "Give this service folder a service.ts that exports its defineService declaration. Keep operations in focused sibling files.",
				}),
			),
		...read
			.filter(
				({ definitions, folder, path, tree }) => posix.basename(path) === "service.ts" && folders.has(folder) && !exportsOnly(tree, definitions),
			)
			.map(
				({ path }): Finding => ({
					file: path,
					line: 1,
					message:
						"Export exactly one named const initialized by a direct defineService call from service.ts. Move other runtime exports to their own files; type exports may stay.",
				}),
			),
	];
});
