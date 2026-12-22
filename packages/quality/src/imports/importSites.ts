import {
	isCallExpression,
	isExportDeclaration,
	isIdentifier,
	isImportDeclaration,
	isImportEqualsDeclaration,
	isLiteralTypeNode,
	isMetaProperty,
	isNamedExports,
	isNamedImports,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "@typescript/native/ast";

export type ImportKind = "import" | "resolve";

export interface ImportSite {
	readonly kind: ImportKind;
	// The line of the import statement or the call.
	readonly line: number;
	readonly node: Node;
	readonly specifier: string;
	readonly type: boolean;
}

const RESOLVES = /\b(?:createRequire\s*\(|require\.resolve\s*\(|import\.meta\.resolve\s*\()/u;

export function lineOf(tree: SourceFile, node: Node): number {
	return tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
}

function typeNames(bindings: Node | undefined): boolean {
	return (
		bindings !== undefined
		&& (isNamedImports(bindings) || isNamedExports(bindings))
		&& bindings.elements.length > 0
		&& bindings.elements.every((element) => element.isTypeOnly)
	);
}

// An import whose every name is a type brings nothing to run.
function typeOnly(node: Node): boolean {
	if (isImportDeclaration(node)) {
		const clause = node.importClause;
		return clause?.phaseModifier === SyntaxKind.TypeKeyword || (clause?.name === undefined && typeNames(clause?.namedBindings));
	}
	if (isExportDeclaration(node)) {
		return node.isTypeOnly || typeNames(node.exportClause);
	}
	return isLiteralTypeNode(node);
}

function imported(tree: SourceFile, node: Node): readonly ImportSite[] {
	const { parent } = node;
	const statement = isImportEqualsDeclaration(parent.parent) ? parent.parent : parent;
	return isStringLiteralLikeNode(node)
		? [{ kind: "import", line: lineOf(tree, statement), node, specifier: node.text, type: tree.isDeclarationFile || typeOnly(statement) }]
		: [];
}

// Node resolves a relative import.meta.resolve() by URL arithmetic alone, so the path need not exist.
function resolves(callee: Node, specifier: string): boolean {
	if (!(isPropertyAccessExpression(callee) && callee.name.text === "resolve")) {
		return false;
	}
	const { expression } = callee;
	if (isMetaProperty(expression)) {
		return !/^[./]/u.test(specifier);
	}
	const required = isCallExpression(expression) ? expression.expression : expression;
	return isIdentifier(required) && required.text === (required === expression ? "require" : "createRequire");
}

function resolved(tree: SourceFile): readonly ImportSite[] {
	const sites: ImportSite[] = [];
	function visit(node: Node): void {
		const argument = isCallExpression(node) ? node.arguments[0] : undefined;
		if (isCallExpression(node) && argument !== undefined && isStringLiteralLikeNode(argument) && resolves(node.expression, argument.text)) {
			sites.push({ kind: "resolve", line: lineOf(tree, node), node: argument, specifier: argument.text, type: false });
		}
		node.forEachChild(visit);
	}
	if (RESOLVES.test(tree.text)) {
		visit(tree);
	}
	return sites;
}

// The compiler lists an import() twice when it parsed the code around it twice.
export function importSites(tree: SourceFile): readonly ImportSite[] {
	return [...[...new Set(tree.imports)].flatMap((node) => imported(tree, node)), ...resolved(tree)];
}
