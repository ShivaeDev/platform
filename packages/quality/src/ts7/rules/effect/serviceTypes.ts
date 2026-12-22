import { isObjectLiteralExpression } from "@typescript/native/ast";
import { type Checker, SymbolFlags, type Type, TypeFlags } from "@typescript/native/sync";
import { declarationsOf, isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeOf, typesOf } from "#compiler/symbols.ts";
import { callerContextData } from "#ts7/callerContextData.ts";
import { clientHandle } from "#ts7/clientHandle.ts";
import { nonEmptyContext } from "#ts7/nonEmptyContext.ts";
import { borrowedData } from "#ts7/rules/effect/borrowedData.ts";
import { valueType } from "#ts7/valueType.ts";

const SERVICE = "~effect/Context/Service";
const CONTEXT = "~effect/Context";

export function serviceTypes(checker: Checker, initializerState = false) {
	const shapes = new Set<Type>();
	const contextData = new Set<Type>();
	const carried = new Map<Type, boolean>();
	const computations = new Map<Type, boolean>();
	function propertyType(type: Type, name: string): Type | undefined {
		const property = propertyOf(type, name);
		return property === undefined ? undefined : typeOf(checker, property);
	}
	function options(type: Type): boolean {
		if (type.getCallSignatures().length > 0) {
			return false;
		}
		return type
			.getProperties()
			.every(
				(property) =>
					(property.flags & SymbolFlags.Optional) !== 0 && checker.getNonNullableType(typeOf(checker, property)).getCallSignatures().length === 0,
			);
	}
	function remember(type: Type, name?: string): void {
		if (propertyOf(type, SERVICE) === undefined) {
			return;
		}
		const shape = propertyType(type, "Service");
		if (initializerState && name !== undefined && shape !== undefined && callerContextData(checker, shape, name)) {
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
			&& (initializerState || !options(shape))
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
		const handle = ["~effect/Effect", "~effect/Stream", "~effect/Fiber", "~effect/Scope/Closeable"].some(
			(brand) => propertyOf(type, brand) !== undefined,
		);
		const symbol = type.getSymbol();
		return (
			handle
			|| (initializerState && propertyOf(type, "~effect/Scope") !== undefined)
			|| (symbol?.name === "AtomContext"
				&& declarationsOf(symbol).some((declaration) =>
					/\/effect\/(?:src|dist)\/reactivity\/Atom\.(?:d\.)?ts$/u.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
				))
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
	function serviceReturn(type: Type): boolean {
		if (isUnionOrIntersection(type)) {
			return type.getTypes().some(serviceReturn);
		}
		const context = propertyType(type, CONTEXT);
		return (
			propertyOf(type, SERVICE) !== undefined
			|| (!computation(type) && (implementation(type) || (context !== undefined && nonEmptyContext(checker, context))))
		);
	}
	function factoryService(type: Type): boolean {
		return !initializerState && type.getCallSignatures().some((signature) => serviceReturn(signature.getReturnType()));
	}
	function exempt(type: Type, handles: boolean): boolean {
		return contextData.has(type) || valueType(type) || (!handles && clientHandle(type));
	}
	function carries(type: Type, handles: boolean, seen = new Set<Type>()): boolean {
		if (seen.has(type) || exempt(type, handles)) {
			return false;
		}
		seen.add(type);
		if (isUnionOrIntersection(type)) {
			return type.getTypes().some((part) => carries(part, handles, seen));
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
		const constraint = checker.getBaseConstraintOfType(type);
		if (constraint !== undefined && carries(constraint, handles, seen)) {
			return true;
		}
		return (
			implementation(type)
			|| factoryService(type)
			|| checker.getIndexInfosOfType(type).some((index) => carries(index.valueType, handles, seen))
			|| typesOf(
				checker,
				type.getProperties().filter((property) => !(property.flags & SymbolFlags.Method)),
			).some((property) => carries(property, handles, seen))
		);
	}
	return {
		carries: (type: Type) => {
			const known = carried.get(type);
			if (known !== undefined) {
				return known;
			}
			const result = carries(type, true);
			carried.set(type, result);
			return result;
		},
		carriesBeyondClientHandles: (type: Type) => carries(type, false),
		computation,
		implementation,
		remember,
	};
}
