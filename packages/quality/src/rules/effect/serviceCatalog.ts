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
import { SymbolFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import servicePackage from "@shivaedev/service/package.json" with { type: "json" };
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSymbols, symbolAt, targetOf, typeOf } from "#compiler/symbols.ts";
import { serviceNames } from "#rules/effect/serviceNames.ts";
import { serviceOrigin } from "#rules/effect/serviceOrigin.ts";
import { serviceTypes } from "#rules/effect/serviceTypes.ts";

const SCOPE = `${servicePackage.name.split("/")[0]}/`;

function catalogued({ api, program }: PackageProgram): readonly SourceFile[] {
	const wanted = program.getSourceFileNames().filter((fileName) => {
		const installed = fileName.replaceAll("\\", "/").split("/node_modules/");
		const dependency = installed.at(-1) ?? "";
		return installed.length === 1 || dependency.startsWith(SCOPE);
	});
	return api.batch(...wanted.map((fileName) => program.getSourceFile.gen(fileName))).flatMap((source) => source ?? []);
}

export function serviceCatalog(compiled: PackageProgram) {
	const { checker } = compiled;
	const services = serviceTypes(compiled);
	const known = new Set<TypeScriptSymbol>();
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
			if (serviceOrigin(checker, resolved)) {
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
		services.remember(typeOf(checker, target), target.name);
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
	const sources = catalogued(compiled);
	askSymbols(compiled, sources.flatMap(serviceNames));
	for (const source of sources) {
		discover(source);
	}
	return services;
}
