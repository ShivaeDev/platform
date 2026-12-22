import {
	type ImportClause,
	type ImportSpecifier,
	isImportClause,
	isImportSpecifier,
	isNamespaceImport,
	type NamespaceImport,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { type BodyReference, provided } from "#bodyReference.ts";
import { declarationsOf } from "#compiler/nodes.ts";
import { targetAt } from "#compiler/symbols.ts";
import type { Trace } from "#compiler/trace.ts";
import { importFrom } from "#rules/stories/importOrigin.ts";

type ImportBindingNode = ImportSpecifier | NamespaceImport | ImportClause;

function importName(node: ImportBindingNode): string | undefined {
	if (isImportSpecifier(node)) {
		return (node.propertyName ?? node.name).text;
	}
	return isImportClause(node) ? "default" : undefined;
}

export function importBinding(node: Node): node is ImportBindingNode {
	return isImportSpecifier(node) || isNamespaceImport(node) || isImportClause(node);
}

export function importedReference(node: ImportBindingNode, from: Trace<BodyReference>, checker: Checker): BodyReference | undefined {
	const module = importFrom(node);
	const target = targetAt(checker, node.name ?? node);
	const resolved = from.symbol(target);
	if (module === undefined || provided(resolved)) {
		return module === undefined ? undefined : resolved;
	}
	const [declared] = declarationsOf(target);
	const name = importName(node);
	return {
		file: declared?.getSourceFile().fileName,
		kind: "import",
		module,
		path: name === undefined ? [] : [declared === undefined || target === undefined ? name : target.name],
	};
}
