import {
	type Expression,
	isBinaryExpression,
	isCallExpression,
	isDeleteExpression,
	isElementAccessExpression,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isPostfixUnaryExpression,
	isPrefixUnaryExpression,
	isPropertyAccessExpression,
	isStringLiteral,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "@typescript/native/ast";

const MUTATORS: ReadonlySet<string> = new Set([
	"add",
	"clear",
	"copyWithin",
	"delete",
	"fill",
	"pop",
	"push",
	"reverse",
	"set",
	"shift",
	"sort",
	"splice",
	"unshift",
]);

function receiver(expression: Expression): string | undefined {
	if (isIdentifier(expression)) {
		return expression.text;
	}
	return isPropertyAccessExpression(expression) || isElementAccessExpression(expression) ? receiver(expression.expression) : undefined;
}

function changedThrough(node: Node): Expression | undefined {
	if (isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.getText() === "Object.assign") {
		return node.arguments[0];
	}
	if (isCallExpression(node) && isPropertyAccessExpression(node.expression) && MUTATORS.has(node.expression.name.text)) {
		return node.expression.expression;
	}
	let assigned: Expression | undefined;
	if (isBinaryExpression(node) && node.operatorToken.kind >= SyntaxKind.FirstAssignment && node.operatorToken.kind <= SyntaxKind.LastAssignment) {
		assigned = node.left;
	} else if (isDeleteExpression(node)) {
		assigned = node.expression;
	} else if (
		(isPrefixUnaryExpression(node) || isPostfixUnaryExpression(node))
		&& (node.operator === SyntaxKind.PlusPlusToken || node.operator === SyntaxKind.MinusMinusToken)
	) {
		assigned = node.operand;
	}
	return assigned !== undefined && (isPropertyAccessExpression(assigned) || isElementAccessExpression(assigned)) ? assigned.expression : undefined;
}

export function mutatedBindings(tree: SourceFile): ReadonlySet<string> {
	const names = new Set<string>();
	function visit(node: Node): void {
		const target = changedThrough(node);
		const name = target === undefined ? undefined : receiver(target);
		if (name !== undefined) {
			names.add(name);
		}
		node.forEachChild(visit);
	}
	visit(tree);
	return names;
}

export interface ImportedChange {
	readonly name: string;
	readonly specifier: string;
}

// Changing an imported container changes the exporting module's state, so the change belongs to the exported name.
export function importedChanges(tree: SourceFile, changed: ReadonlySet<string>): readonly ImportedChange[] {
	return tree.statements.flatMap((statement) => {
		if (!(isImportDeclaration(statement) && isStringLiteral(statement.moduleSpecifier))) {
			return [];
		}
		const specifier = statement.moduleSpecifier.text;
		const bindings = statement.importClause?.namedBindings;
		return bindings !== undefined && isNamedImports(bindings)
			? bindings.elements
					.filter((element) => changed.has(element.name.text))
					.map((element) => ({ name: (element.propertyName ?? element.name).text, specifier }))
			: [];
	});
}
