import { Effect } from "effect";
import {
	type CallExpression,
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isImportDeclaration,
	isImportSpecifier,
	isMethodDeclaration,
	isNamespaceImport,
	isPropertyAccessExpression,
	type Node,
	type SourceFile as Tree,
} from "typescript/ast";
import { findingAt } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { defineRule } from "#rule.ts";
import { type ImportBindings, importBindings, NAMESPACE } from "#rules/stories/importBindings.ts";
import { nodesWhere, unwrapped } from "#rules/stories/syntax.ts";
import { DEFINE_SERVICE, directServiceDefinitions, namesDefineService } from "#serviceAssemblySyntax.ts";
import { inventoriedMethods, type ServiceAssemblyProblem, serviceDefinitionProblems } from "#serviceDefinitionProblems.ts";

const INDIRECT = "Call the imported defineService directly in a top-level service declaration.";

function indirectReferences(tree: Tree, bindings: ImportBindings, definitions: readonly CallExpression[]): readonly Node[] {
	const direct = new Set<Node>(definitions.map(({ expression }) => unwrapped(expression)));
	return nodesWhere(tree, isIdentifier).filter(
		(node) => namesDefineService(node, bindings) && !(direct.has(node) || isImportSpecifier(node.parent) || isPropertyAccessExpression(node.parent)),
	);
}

function implementationBodies(tree: Tree, inventories: ReadonlySet<Node>): readonly Node[] {
	const found: Node[] = [];
	function visit(node: Node): void {
		const implemented =
			(isArrowFunction(node) || isFunctionExpression(node) || isFunctionDeclaration(node) || isMethodDeclaration(node)) && node.body !== undefined;
		if (implemented && !inventories.has(node)) {
			found.push(node);
		} else {
			node.forEachChild(visit);
		}
	}
	visit(tree);
	return found;
}

function namespaceImports(tree: Tree, bindings: ImportBindings): readonly Node[] {
	return tree.statements.filter(isImportDeclaration).flatMap(({ importClause }) => {
		const named = importClause?.namedBindings;
		return named !== undefined && isNamespaceImport(named) && bindings.get(named.name.text)?.module === DEFINE_SERVICE ? [named] : [];
	});
}

function problemsIn(tree: Tree): readonly ServiceAssemblyProblem[] {
	const bindings = importBindings(tree);
	const imported = new Set([...bindings.values()].filter(({ module }) => module === DEFINE_SERVICE).map((binding) => binding.imported));
	if (!(imported.has("defineService") || imported.has(NAMESPACE))) {
		return [];
	}
	const definitions = directServiceDefinitions(tree, bindings);
	const undeclared = imported.has("defineService") && definitions.length === 0;
	return [
		...namespaceImports(tree, bindings).map((node) => ({ message: "Import and call defineService directly.", node })),
		...[...indirectReferences(tree, bindings, definitions), ...(undeclared ? [tree] : [])].map((node) => ({ message: INDIRECT, node })),
		...definitions.flatMap((definition) => serviceDefinitionProblems(definition, bindings)),
		...implementationBodies(tree, new Set(definitions.flatMap(inventoriedMethods))).map((node) => ({
			message: "Move this implementation body to a named export in its own focused file.",
			node,
		})),
	];
}

export const serviceDefinitionAssembly = defineRule({
	check: ({ sources }) =>
		Effect.gen(function* () {
			const compiler = yield* Compiler;
			const trees = yield* compiler.sourceTrees(sources.filter(({ text }) => text.includes(DEFINE_SERVICE)));
			return [...trees].flatMap(([{ path }, tree]) => problemsIn(tree).map(({ message, node }) => findingAt({ path, tree }, node, message)));
		}),
	description:
		"Keep defineService declarations as top-level inventories of imported operations. Move implementation bodies out of the assembly file.\n\nList id, requires, methods and, when the service owns state, initialize directly. Import a named initializer and named Effect.fn operations from focused files; state factories capture only owned lifetime state; genericMethod may wrap those references. The service-model rule verifies tracing and owned state. Includes adapters and tests; no config exceptions or inline suppressions.",
	id: "effect/service-definition-assembly",
	registrable: false,
});
