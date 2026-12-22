import {
	type Declaration,
	findAncestor,
	type Identifier,
	type ImportClause,
	type ImportSpecifier,
	isIdentifier,
	isImportClause,
	isImportDeclaration,
	isImportSpecifier,
	isNamespaceImport,
	isShorthandPropertyAssignment,
	isStringLiteral,
	isTypeOnlyImportDeclaration,
	type NamespaceImport,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker, Program } from "@typescript/native/sync";
import type { CodePart, ImportFact } from "#facts.ts";
import { unresolved } from "#missingImports.ts";
import { declarationsOf } from "#typeReading.ts";

export interface Copying {
	readonly checker: Checker;
	// Names the copied part in a refusal, such as "notes.get payload".
	readonly label: string;
	readonly program: Program;
	readonly refuse: (message: string) => void;
}

const LOCAL_DECLARATIONS = new Set([
	SyntaxKind.VariableDeclaration,
	SyntaxKind.FunctionDeclaration,
	SyntaxKind.ClassDeclaration,
	SyntaxKind.InterfaceDeclaration,
	SyntaxKind.TypeAliasDeclaration,
	SyntaxKind.EnumDeclaration,
	SyntaxKind.ModuleDeclaration,
	SyntaxKind.Parameter,
	SyntaxKind.BindingElement,
]);

type ImportBinding = ImportSpecifier | ImportClause | NamespaceImport;

function importBinding(declaration: Declaration): ImportBinding | undefined {
	return isImportSpecifier(declaration) || isImportClause(declaration) || isNamespaceImport(declaration) ? declaration : undefined;
}

function importedName(binding: ImportBinding): string {
	if (isImportClause(binding)) {
		return "default";
	}
	return isNamespaceImport(binding) ? "*" : (binding.propertyName ?? binding.name).text;
}

function importFact(copying: Copying, binding: ImportBinding, local: string): ImportFact | undefined {
	const declaration = findAncestor(binding, isImportDeclaration);
	if (declaration === undefined || !isStringLiteral(declaration.moduleSpecifier)) {
		return undefined;
	}
	const specifier = declaration.moduleSpecifier.text;
	const file = declaration.getSourceFile().fileName;
	if (specifier.startsWith(".")) {
		copying.refuse(
			`${copying.label} imports ${local} by the relative path "${specifier}" in ${file}; import it through a package import, such as a # specifier, so the generated file can import it too`,
		);
		return undefined;
	}
	const name = importedName(binding);
	const target = copying.program.getResolvedModuleFromModuleSpecifier(declaration.moduleSpecifier, file)?.resolvedFileName;
	if (target === undefined && copying.checker.getSymbolAtLocation(declaration.moduleSpecifier) === undefined) {
		copying.refuse(`${copying.label} uses ${local}, ${unresolved({ file, specifier })}`);
		return undefined;
	}
	return { local, name, specifier, target, typeOnly: isTypeOnlyImportDeclaration(binding), writtenIn: file };
}

function referenceOf(copying: Copying, node: Node, identifier: Identifier): ImportFact | "local" | undefined {
	const { checker } = copying;
	const symbol = isShorthandPropertyAssignment(identifier.parent)
		? checker.getShorthandAssignmentValueSymbol(identifier.parent)
		: checker.getSymbolAtLocation(identifier);
	const declaration = declarationsOf(symbol)[0];
	if (declaration === undefined) {
		return undefined;
	}
	const binding = importBinding(declaration);
	if (binding !== undefined) {
		return importFact(copying, binding, identifier.text);
	}
	const inside = declaration.pos >= node.pos && declaration.end <= node.end;
	const sameFile = declaration.getSourceFile() === node.getSourceFile();
	return sameFile && !inside && LOCAL_DECLARATIONS.has(declaration.kind) ? "local" : undefined;
}

// The code as written, with each imported name kept as its import, so the generated file can import and rename it.
export function copiedCode(copying: Copying, node: Node): readonly CodePart[] {
	const source = node.getSourceFile();
	const parts: CodePart[] = [];
	let position = node.getStart(source);
	function visit(child: Node) {
		if (isIdentifier(child)) {
			const reference = referenceOf(copying, node, child);
			if (reference === "local") {
				copying.refuse(
					`${copying.label} uses ${child.text}, which is declared in ${source.fileName}; move it to a module the operation imports it from, such as the module's model file`,
				);
			} else if (reference !== undefined) {
				const shorthand = isShorthandPropertyAssignment(child.parent) ? `${child.text}: ` : "";
				parts.push(source.text.slice(position, child.getStart(source)) + shorthand, reference);
				position = child.end;
			}
		}
		child.forEachChild(visit);
	}
	visit(node);
	parts.push(source.text.slice(position, node.end));
	return parts.filter((part) => part !== "");
}
