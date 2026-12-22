import { isObjectLiteralExpression } from "@typescript/native/ast";
import { SymbolFlags, type Type } from "@typescript/native/sync";
import { callerContextData } from "#callerContextData.ts";
import { declarationsOf, declaredAt, isUnionOrIntersection } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askProperties, constraintOf, propertyOf, typeOf, typesOf } from "#compiler/symbols.ts";
import { nonEmptyContext } from "#nonEmptyContext.ts";
import { serviceKey } from "#rules/effect/serviceKey.ts";
import { shapeOwner } from "#rules/effect/serviceShape.ts";
import { valueType } from "#valueType.ts";

const SERVICE = "~effect/Context/Service";
const CONTEXT = "~effect/Context";
const HANDLES = ["~effect/Effect", "~effect/Stream", "~effect/Fiber", "~effect/Scope/Closeable"];
const SCOPE = "~effect/Scope";

export function serviceTypes(compiled: PackageProgram) {
	const { checker } = compiled;
	const carried = new Map<Type, boolean>();
	const computations = new Map<Type, boolean>();
	function propertyType(type: Type, name: string): Type | undefined {
		const property = propertyOf(type, name);
		return property === undefined ? undefined : typeOf(checker, property);
	}
	function caller(type: Type): boolean {
		const shape = propertyType(type, "Service");
		return shape !== undefined && callerContextData(checker, shape, type.getSymbol()?.name ?? "");
	}
	function named(type: Type | undefined): boolean {
		return [type?.getSymbol(), type?.getAliasSymbol()].some((symbol) => {
			if (symbol === undefined) {
				return false;
			}
			const owner = declarationsOf(symbol)
				.map(shapeOwner)
				.find((name) => name !== undefined);
			return owner === undefined ? serviceKey(checker, symbol) : type === undefined || !callerContextData(checker, type, owner);
		});
	}
	function computation(type: Type): boolean {
		const known = computations.get(type) ?? computes(type);
		computations.set(type, known);
		return known;
	}
	function computes(type: Type): boolean {
		const handle = HANDLES.some((brand) => propertyOf(type, brand) !== undefined);
		const symbol = type.getSymbol();
		return (
			handle
			|| propertyOf(type, SCOPE) !== undefined
			|| (symbol?.name === "AtomContext" && declaredAt(symbol, /\/effect\/(?:src|dist)\/reactivity\/Atom\.(?:d\.)?ts$/iu))
		);
	}
	function implementation(type: Type): boolean {
		if (named(type)) {
			return true;
		}
		const declaration = type.getSymbol()?.valueDeclaration?.resolve();
		return declaration !== undefined && isObjectLiteralExpression(declaration) && named(checker.getContextualType(declaration));
	}
	function someCarries(types: readonly Type[], seen: Set<Type>): boolean {
		askProperties(compiled, types, [SERVICE, CONTEXT, ...HANDLES, SCOPE]);
		return types.some((type) => carries(type, seen));
	}
	function carries(type: Type, seen = new Set<Type>()): boolean {
		if (seen.has(type) || valueType(type)) {
			return false;
		}
		seen.add(type);
		if (isUnionOrIntersection(type)) {
			return someCarries(type.getTypes(), seen);
		}
		if (propertyOf(type, SERVICE) !== undefined) {
			return !caller(type);
		}
		const context = propertyType(type, CONTEXT);
		if (context !== undefined) {
			return nonEmptyContext(checker, context);
		}
		if (computation(type)) {
			return false;
		}
		const constraint = constraintOf(checker, type);
		if (constraint !== undefined && carries(constraint, seen)) {
			return true;
		}
		return (
			implementation(type)
			|| checker.getIndexInfosOfType(type).some((index) => carries(index.valueType, seen))
			|| someCarries(
				typesOf(
					checker,
					type.getProperties().filter((property) => !(property.flags & SymbolFlags.Method)),
				),
				seen,
			)
		);
	}
	return {
		carries: (type: Type) => {
			const known = carried.get(type);
			if (known !== undefined) {
				return known;
			}
			const result = carries(type);
			carried.set(type, result);
			return result;
		},
		computation,
		implementation,
	};
}
