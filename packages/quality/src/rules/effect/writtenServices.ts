import {
	type Declaration,
	isClassDeclaration,
	isParameterDeclaration,
	isTypeQueryNode,
	isVariableDeclaration,
	type Node,
	type SourceFile,
	type TypeNode,
} from "@typescript/native/ast";
import type { Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf, declaredAt } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSymbols, propertyOf, targetAt } from "#compiler/symbols.ts";
import { serviceOrigin } from "#rules/effect/serviceOrigin.ts";
import { serviceShape } from "#rules/effect/serviceShape.ts";
import { declaredNames, type WrittenName, writtenNames } from "#rules/effect/writtenNames.ts";

const LIBRARY = /\/(?:typescript|@typescript\/[^/]+|@types\/[^/]+|react)\/|\/lib\.[a-z0-9.]*\.d\.ts$/u;

function parameterNames(node: Node): readonly WrittenName[] {
	const names: WrittenName[] = isParameterDeclaration(node) && node.type !== undefined ? [...writtenNames(node.type)] : [];
	node.forEachChild((child) => {
		names.push(...parameterNames(child));
	});
	return names;
}

// A Reference has a default, so its value is a setting and only its key is a service.
function reference(declaration: Declaration): boolean {
	return isVariableDeclaration(declaration) && /^Context\.Reference\b/u.test((declaration.type ?? declaration.initializer)?.getText() ?? "");
}

export function writtenServices(compiled: PackageProgram, sources: readonly SourceFile[]) {
	const { checker } = compiled;
	const known = new Map<TypeScriptSymbol, readonly WrittenName[] | "service">();
	// An interface that extends a service's shape, such as a test clock, is a value and no key.
	function key(target: TypeScriptSymbol): boolean {
		return (
			serviceOrigin(checker, target)
			&& (declarationsOf(target).some((declaration) => isVariableDeclaration(declaration) || isClassDeclaration(declaration))
				|| propertyOf(checker.getDeclaredTypeOfSymbol(target), "~effect/Context/Service") !== undefined)
		);
	}
	function service(target: TypeScriptSymbol): boolean {
		if (target.name === "Context" && declaredAt(target, /\/effect\/(?:src|dist)\/Context\./u)) {
			return true;
		}
		return !target.declarations.every(({ path }) => LIBRARY.test(path)) && (key(target) || declarationsOf(target).some(serviceShape));
	}
	function follow(names: readonly WrittenName[]): void {
		if (names.length === 0) {
			return;
		}
		askSymbols(
			compiled,
			names.map(({ name }) => name),
		);
		const deeper: WrittenName[] = [];
		for (const { name } of names) {
			const target = targetAt(checker, name);
			if (target === undefined || known.has(target)) {
				continue;
			}
			if (service(target)) {
				known.set(target, "service");
				continue;
			}
			const own = target.declarations.some(({ path }) => path.includes("/node_modules/")) ? [] : declarationsOf(target).flatMap(declaredNames);
			known.set(target, own);
			deeper.push(...own);
		}
		follow(deeper);
	}
	function services({ name, type }: WrittenName, seen: Set<TypeScriptSymbol>): readonly TypeNode[] {
		const target = targetAt(checker, name);
		if (target === undefined || seen.has(target)) {
			return [];
		}
		const found = known.get(target) ?? [];
		if (found === "service") {
			return isTypeQueryNode(type) || !declarationsOf(target).some(reference) ? [type] : [];
		}
		seen.add(target);
		return found.flatMap((part) => services(part, seen));
	}
	follow(sources.flatMap(parameterNames));
	return (type: TypeNode): readonly TypeNode[] => writtenNames(type).flatMap((written) => services(written, new Set()));
}
