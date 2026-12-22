import {
	type ImportSpecifier,
	isCallExpression,
	isClassDeclaration,
	isImportSpecifier,
	isNamespaceImport,
	isTypeReferenceNode,
	isVariableDeclaration,
	type NamespaceImport,
	type Node,
	type SourceFile,
	type TypeReferenceNode,
} from "@typescript/native/ast";
import { type Program, SymbolFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import servicePackage from "@shivaedev/service/package.json" with { type: "json" };
import { declarationsOf } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSymbols, symbolAt, targetOf, typeOf } from "#compiler/symbols.ts";
import { serviceNames } from "#ts7/rules/effect/serviceNames.ts";
import { serviceOrigin } from "#ts7/rules/effect/serviceOrigin.ts";
import { serviceTypes } from "#ts7/rules/effect/serviceTypes.ts";

function catalogued(program: Program, prefixes: readonly string[], initializerState: boolean): readonly SourceFile[] {
	return program
		.getSourceFileNames()
		.filter((fileName) => {
			const installed = fileName.replaceAll("\\", "/").split("/node_modules/");
			const dependency = installed.at(-1) ?? "";
			return (
				(initializerState || !/(?:^|\/)test-support\//u.test(fileName))
				&& (installed.length === 1 || prefixes.some((prefix) => dependency.startsWith(prefix)))
			);
		})
		.flatMap((fileName) => program.getSourceFile(fileName) ?? []);
}

export function serviceCatalog(compiled: PackageProgram, packages: readonly string[] = [], initializerState = false) {
	const { checker, program } = compiled;
	const prefixes = [servicePackage.name, ...packages].map((name) => `${name.startsWith("@") ? name.split("/")[0] : name}/`);
	const services = serviceTypes(checker, initializerState);
	const known = new Set<TypeScriptSymbol>();
	function runtimeSymbol(symbol: TypeScriptSymbol): boolean {
		return initializerState || declarationsOf(symbol).some((declaration) => !/(?:^|\/)test-support\//u.test(declaration.getSourceFile().fileName));
	}
	function imported(node: ImportSpecifier | NamespaceImport): void {
		const symbol = symbolAt(checker, node.name);
		if (symbol === undefined) {
			return;
		}
		const target = targetOf(checker, symbol);
		if (known.has(target)) {
			return;
		}
		known.add(target);
		const candidates = target.flags & SymbolFlags.Module ? checker.getExportsOfModule(target) : [target];
		for (const candidate of candidates) {
			const resolved = targetOf(checker, candidate);
			if (runtimeSymbol(resolved) && serviceOrigin(checker, resolved)) {
				services.remember(typeOf(checker, resolved), resolved.name);
			}
		}
	}
	function referenced(node: TypeReferenceNode): void {
		if (!serviceOrigin(checker, node.typeName)) {
			return;
		}
		const symbol = symbolAt(checker, node.typeName);
		if (symbol === undefined) {
			return;
		}
		const target = targetOf(checker, symbol);
		if (runtimeSymbol(target)) {
			services.remember(typeOf(checker, target), target.name);
		}
	}

	function named(node: Node): void {
		if (!(isClassDeclaration(node) || isVariableDeclaration(node)) || node.name === undefined || !serviceOrigin(checker, node.name)) {
			return;
		}
		const symbol = symbolAt(checker, node.name);
		if (symbol !== undefined) {
			services.remember(typeOf(checker, symbol), symbol.name);
		}
	}

	function discover(node: Node): void {
		if (isCallExpression(node) && serviceOrigin(checker, node.expression)) {
			services.remember(checker.getTypeAtLocation(node));
		}
		if (isImportSpecifier(node) || isNamespaceImport(node)) {
			imported(node);
		}
		named(node);
		if (isTypeReferenceNode(node)) {
			referenced(node);
		}
		node.forEachChild(discover);
	}
	const sources = catalogued(program, prefixes, initializerState);
	askSymbols(compiled, sources.flatMap(serviceNames));
	for (const source of sources) {
		discover(source);
	}
	return services;
}
