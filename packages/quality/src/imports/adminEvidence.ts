import {
	type CallExpression,
	isCallExpression,
	isFunctionDeclaration,
	isIdentifier,
	isPropertyAccessExpression,
	isVariableStatement,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "@typescript/native/ast";
import { type AdminBindings, adminBindings } from "#imports/adminBindings.ts";

export function sourceRoot(path: string): string | undefined {
	return /^(?:.*\/)?src\//u.exec(path)?.[0];
}

export function adminPath(path: string): boolean {
	const root = sourceRoot(path);
	return root !== undefined && path.slice(root.length).split("/").includes("admin");
}

export function composition(path: string): boolean {
	return /(?:^|\/)(?:registration|modules?)\.[cm]?[jt]sx?$/u.test(path);
}

function adminCall(node: CallExpression, bindings: AdminBindings): boolean {
	if (isIdentifier(node.expression) && bindings.factories.has(node.expression.text)) {
		return true;
	}
	const expression = isCallExpression(node.expression) ? node.expression.expression : node.expression;
	const callee = isPropertyAccessExpression(expression) ? expression.name.text : expression.getText();
	return bindings.guards.has(callee) && node.arguments.some((argument) => isIdentifier(argument) && bindings.permissions.has(argument.text));
}

function exportedRegistration(node: Node): boolean {
	if (!(isFunctionDeclaration(node) || isVariableStatement(node))) {
		return false;
	}
	const exported = node.modifiers?.some((modifier) => modifier.kind === SyntaxKind.ExportKeyword);
	const names = isFunctionDeclaration(node) ? [node.name?.text] : node.declarationList.declarations.map((declaration) => declaration.name.getText());
	return exported === true && names.includes("adminRegistration");
}

export function adminEvidence(tree: SourceFile): boolean {
	const bindings = adminBindings(tree);
	function visit(node: Node): boolean {
		return (isCallExpression(node) && adminCall(node, bindings)) || exportedRegistration(node) || (node.forEachChild(visit) ?? false);
	}
	return visit(tree);
}
