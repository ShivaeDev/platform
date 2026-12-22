import { isObjectLiteralExpression } from "@typescript/native/ast";
import { SymbolFlags, type Type, TypeFlags } from "@typescript/native/sync";
import { callerContextData } from "#callerContextData.ts";
import { declaredAt, isUnionOrIntersection } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askProperties, constraintOf, propertyOf, typeOf, typesOf } from "#compiler/symbols.ts";
import { nonEmptyContext } from "#nonEmptyContext.ts";
import { borrowedData } from "#rules/effect/borrowedData.ts";
import { valueType } from "#valueType.ts";

const SERVICE = "~effect/Context/Service";
const CONTEXT = "~effect/Context";
const HANDLES = ["~effect/Effect", "~effect/Stream", "~effect/Fiber", "~effect/Scope/Closeable"];
const SCOPE = "~effect/Scope";

export function serviceTypes(compiled: PackageProgram) {
	const { checker } = compiled;
	const shapes = new Set<Type>();
	const contextData = new Set<Type>();
	const carried = new Map<Type, boolean>();
	const computations = new Map<Type, boolean>();
	function propertyType(type: Type, name: string): Type | undefined {
		const property = propertyOf(type, name);
		return property === undefined ? undefined : typeOf(checker, property);
	}
	function remember(type: Type, name?: string): void {
		if (propertyOf(type, SERVICE) === undefined) {
			return;
		}
		const shape = propertyType(type, "Service");
		if (name !== undefined && shape !== undefined && callerContextData(checker, shape, name)) {
			contextData.add(type);
			contextData.add(shape);
			shapes.delete(shape);
			return;
		}
		if (shape === undefined || contextData.has(shape) || borrowedData(checker, type, shape, name)) {
			return;
		}
		if (
			shape.flags & TypeFlags.Object
			&& (shape.getProperties().length > 0 || shape.getCallSignatures().length > 0)
			&& checker.getIndexInfosOfType(shape).length === 0
			&& (shape.getCallSignatures().length === 0 || propertyOf(type, "~effect/Context/Reference") === undefined)
		) {
			shapes.add(shape);
		}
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
		if (shapes.has(type)) {
			return true;
		}
		const declaration = type.getSymbol()?.valueDeclaration?.resolve();
		const contextual = declaration !== undefined && isObjectLiteralExpression(declaration) ? checker.getContextualType(declaration) : undefined;
		return contextual !== undefined && shapes.has(contextual);
	}
	function someCarries(types: readonly Type[], seen: Set<Type>): boolean {
		askProperties(compiled, types, [SERVICE, CONTEXT, ...HANDLES, SCOPE]);
		return types.some((type) => carries(type, seen));
	}
	function carries(type: Type, seen = new Set<Type>()): boolean {
		if (seen.has(type) || contextData.has(type) || valueType(type)) {
			return false;
		}
		seen.add(type);
		if (isUnionOrIntersection(type)) {
			return someCarries(type.getTypes(), seen);
		}
		if (propertyOf(type, SERVICE) !== undefined) {
			return true;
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
		remember,
	};
}
