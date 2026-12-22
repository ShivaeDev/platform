import {
	type ArrowFunction,
	type FunctionExpression,
	isArrayLiteralExpression,
	isCallExpression,
	isPropertyAccessExpression,
} from "@typescript/native/ast";
import { type BuildBindings, buildEntryValue } from "#buildEntryValue.ts";
import { buildArguments, buildHelper } from "#buildHelper.ts";
import type { BuildModules } from "#buildModules.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";

export function mappedBuildBindings(
	callback: ArrowFunction | FunctionExpression,
	bindings: BuildBindings,
	modules: BuildModules,
): readonly BuildBindings[] {
	const callee = isCallExpression(callback.parent) ? callback.parent.expression : undefined;
	const [parameter] = callback.parameters;
	if (callee === undefined || !isPropertyAccessExpression(callee) || callee.name.text !== "map" || parameter === undefined) {
		return [bindings];
	}
	const mapped = buildEntryValue(callee.expression, bindings);
	const helper = isCallExpression(mapped) ? buildHelper(mapped, modules, bindings) : undefined;
	const returned = returnValues(helper).find((value) => value !== undefined);
	const known = helper !== undefined && isCallExpression(mapped) ? buildArguments(helper, mapped, bindings) : bindings;
	const array = returned === undefined ? mapped : buildEntryValue(returned, known);
	return isArrayLiteralExpression(array)
		? array.elements.map((element) => new Map([...known, [parameter, buildEntryValue(element, known)]]))
		: [bindings];
}
