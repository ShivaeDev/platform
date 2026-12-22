import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isIdentifier,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isVariableStatement,
	type ObjectLiteralExpression,
	type SourceFile,
} from "@typescript/native/ast";
import { type ImportBindings, importBindings } from "#ts7/rules/stories/importBindings.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

export const DEFINE_SERVICE = "@shivaedev/service/defineService.ts";

export function namesDefineService(node: Expression, bindings: ImportBindings): boolean {
	const binding = isIdentifier(node) ? bindings.get(node.text) : undefined;
	return binding?.imported === "defineService" && binding.module === DEFINE_SERVICE;
}

export function directServiceDefinitions(source: SourceFile, bindings = importBindings(source)): readonly CallExpression[] {
	return source.statements
		.filter(isVariableStatement)
		.flatMap(({ declarationList }) => [...declarationList.declarations])
		.flatMap(({ initializer }) => {
			const value = initializer === undefined ? undefined : unwrapped(initializer);
			return value !== undefined && isCallExpression(value) && namesDefineService(unwrapped(value.expression), bindings) ? [value] : [];
		});
}

export function serviceProperty(object: ObjectLiteralExpression, name: string): Expression | undefined {
	const member = object.properties.find(
		(candidate) =>
			(isPropertyAssignment(candidate) || isShorthandPropertyAssignment(candidate)) && isIdentifier(candidate.name) && candidate.name.text === name,
	);
	if (member !== undefined && isPropertyAssignment(member)) {
		return member.initializer;
	}
	return member !== undefined && isShorthandPropertyAssignment(member) && isIdentifier(member.name) ? member.name : undefined;
}
