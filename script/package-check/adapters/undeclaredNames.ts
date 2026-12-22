import { type EntityName, isImportTypeNode, isTypeQueryNode, isTypeReferenceNode, type Node, type SourceFile } from "@typescript/native/ast";
import type { Program } from "@typescript/native/async";

function namesIn(node: Node): EntityName[] {
	const names: EntityName[] = [];
	if (isTypeReferenceNode(node)) {
		names.push(node.typeName);
	} else if (isTypeQueryNode(node)) {
		names.push(node.exprName);
	} else if (isImportTypeNode(node) && node.qualifier !== undefined) {
		names.push(node.qualifier);
	}
	node.forEachChild((child) => {
		names.push(...namesIn(child));
	});
	return names;
}

function placed(tree: SourceFile, name: EntityName): string {
	const { line } = tree.getLineAndCharacterOfPosition(name.getStart(tree));
	return `${tree.fileName.split("/node_modules/").at(-1)}:${line + 1}`;
}

// TypeScript reports no unknown name inside an object type that is a type argument of an import type, and every published service is such a type.
export async function undeclaredNames(program: Program, declarations: readonly string[]): Promise<string[]> {
	const { checker } = program.getProject();
	const trees = await Promise.all(declarations.map((file) => program.getSourceFile(file)));
	const names = trees.flatMap((tree) => (tree === undefined ? [] : namesIn(tree).map((name) => ({ name, tree }))));
	// One question for all names, because each question is a round trip to the compiler's process.
	const symbols = await checker.getSymbolAtLocation(names.map(({ name }) => name));
	return names
		.map(({ name, tree }) => ({ place: placed(tree, name), text: name.getText(tree) }))
		.filter(({ text }, index) => text !== "globalThis" && (symbols[index]?.declarations ?? []).length === 0)
		.map(({ place, text }) => `${place} names ${text}, which nothing declares`);
}
