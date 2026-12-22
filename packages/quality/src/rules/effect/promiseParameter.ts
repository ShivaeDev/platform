import { isParameterDeclaration, type Node } from "@typescript/native/ast";
import type { Checker, IntersectionType, Type, Symbol as TypeScriptSymbol, UnionType } from "@typescript/native/sync";
import { isUnionOrIntersection } from "#compiler/nodes.ts";
import { constraintOf, typeAt } from "#compiler/symbols.ts";

// A type an installed package declares, such as React's ReactNode, may include a Promise that this parameter never asks for. TypeScript's own library is installed too, and what it declares, such as fetch, stays the host's although Node's types declare it again.
const OUTSIDE = /\/node_modules\/(?!.*\/node_modules\/)(?!@shivaedev\/|@typescript\/|typescript\/)/u;

function onlyOutside(symbol: TypeScriptSymbol | undefined): boolean {
	return symbol !== undefined && symbol.declarations.length > 0 && symbol.declarations.every(({ path }) => OUTSIDE.test(path));
}

function promise(type: Type): boolean {
	return ["Promise", "PromiseLike"].includes(type.getSymbol()?.name ?? "");
}

// React's ReactNode loses its name when a utility type takes members out, but its Promise still awaits a type that React names.
function outsideMember(checker: Checker, type: Type): boolean {
	return promise(type) && type.isTypeReference() && checker.getTypeArguments(type).some((awaited) => onlyOutside(awaited.getAliasSymbol()));
}

function ownParts(checker: Checker, type: IntersectionType | UnionType): readonly Type[] {
	const origin = type.isUnionType() ? type.getOrigin() : undefined;
	const written = origin !== undefined && isUnionOrIntersection(origin) ? origin : type;
	return written.getTypes().filter((part) => !outsideMember(checker, part));
}

export function promiseParameter(checker: Checker) {
	const known = new Map<Type, boolean>();
	function carries(type: Type, seen: Set<Type>): boolean {
		if (seen.has(type)) {
			return false;
		}
		seen.add(type);
		if (promise(type)) {
			return true;
		}
		if (onlyOutside(type.getAliasSymbol() ?? type.getSymbol())) {
			return false;
		}
		if (isUnionOrIntersection(type)) {
			return ownParts(checker, type).some((part) => carries(part, seen));
		}
		const constraint = constraintOf(checker, type);
		return (
			(constraint !== undefined && carries(constraint, seen))
			|| type.getCallSignatures().some((signature) => carries(signature.getReturnType(), seen))
		);
	}
	return (node: Node): string | undefined => {
		if (!isParameterDeclaration(node)) {
			return undefined;
		}
		const type = typeAt(checker, node);
		const found = known.get(type) ?? carries(type, new Set());
		known.set(type, found);
		return found ? `Promise-typed parameter (${node.name.getText()})` : undefined;
	};
}
