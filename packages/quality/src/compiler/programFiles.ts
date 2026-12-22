import { join } from "node:path";
import { isCallExpression, isIdentifier, isPropertyAccessExpression, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSymbols } from "#compiler/symbols.ts";
import type { Finding, SourceFile } from "#rule.ts";

export interface ProgramFile {
	readonly path: string;
	readonly tree: Tree;
}

function named(node: Node): boolean {
	const { parent } = node;
	const called = isPropertyAccessExpression(parent) && isCallExpression(parent.parent) && parent.parent.expression === parent;
	return called || !("name" in parent && parent.name === node);
}

function references(tree: Tree): readonly Node[] {
	const names: Node[] = [];
	function visit(node: Node): void {
		if (isIdentifier(node) && named(node)) {
			names.push(node);
		}
		node.forEachChild(visit);
	}
	visit(tree);
	return names;
}

// Nearly every check asks what a name refers to, so those answers come in one request.
export function askNames(compiled: PackageProgram, files: readonly ProgramFile[]): void {
	askSymbols(
		compiled,
		files.flatMap(({ tree }) => references(tree)),
	);
}

export function programFiles(compiled: PackageProgram, root: string, files: readonly SourceFile[]): readonly ProgramFile[] {
	const trees = compiled.api.batch(...files.map((file) => compiled.program.getSourceFile.gen(join(root, file.path))));
	const read = files.flatMap(({ path }, index) => {
		const tree = trees[index];
		return tree === undefined ? [] : [{ path, tree }];
	});
	askNames(compiled, read);
	return read;
}

export function findingAt({ path, tree }: ProgramFile, node: Node, message: string): Finding {
	return { file: path, line: tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1, message };
}
