import { posix } from "node:path";
import {
	type Expression,
	isCallExpression,
	isConditionalExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isSpreadAssignment,
	isStringLiteral,
	type Node,
	type ObjectLiteralElementLike,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import { signatureAt, typeAt } from "#compiler/symbols.ts";
import { effectApi, resolvedValue } from "#serviceModelSyntax.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";
import { serviceProperty } from "#ts7/serviceAssemblySyntax.ts";

function operationValues(checker: Checker, expression: Expression, seen = new Set<Node>()): readonly Node[] {
	const value = resolvedValue(checker, expression);
	if (seen.has(value)) {
		return [value];
	}
	seen.add(value);
	if (isConditionalExpression(value)) {
		return [value.whenTrue, value.whenFalse].flatMap((branch) => operationValues(checker, branch, new Set(seen)));
	}
	if (!isCallExpression(value)) {
		return [value];
	}
	if (isCallExpression(value.expression) && effectApi(checker, value.expression.expression, "fn")) {
		return [value];
	}
	if (isPropertyAccessExpression(value.expression) && value.expression.name.text === "pipe") {
		return operationValues(checker, value.expression.expression, seen);
	}
	// genericMethod preserves the operation rather than introducing a new implementation.
	if (/\/service\/(?:src|dist)\/genericMethod\.(?:d\.)?ts$/iu.test(signatureAt(checker, value)?.declaration?.path ?? "")) {
		const method = value.arguments[0];
		return method === undefined ? [value] : operationValues(checker, method, seen);
	}
	const reference = resolvedValue(checker, value.expression);
	if (isFunctionLike(reference)) {
		const returns = returnValues(reference).flatMap((item) => (item === undefined ? [] : operationValues(checker, item, new Set(seen))));
		return returns.length > 0 ? returns : [value];
	}
	return [value];
}

type OperationLocations = Map<string, Map<string, Node>>;

interface OperationProblem {
	readonly message: string;
	readonly node: Node;
}

function tracedOperation(checker: Checker, value: Node, span: string): boolean {
	if (!(isCallExpression(value) && isCallExpression(value.expression))) {
		return false;
	}
	const label = value.expression.arguments[0];
	return effectApi(checker, value.expression.expression, "fn") && label !== undefined && isStringLiteral(label) && label.text === span;
}

function operationProblems(
	checker: Checker,
	object: ObjectLiteralExpression,
	member: ObjectLiteralElementLike,
	service: string | undefined,
	file: string,
	locations: OperationLocations,
): readonly OperationProblem[] {
	const name = isSpreadAssignment(member) ? undefined : member.name;
	if (name === undefined || !(isIdentifier(name) || isStringLiteral(name))) {
		return [];
	}
	const expression = serviceProperty(object, name.text);
	const span = `${service ?? "Service"}.${name.text}`;
	const values = expression === undefined ? [member] : operationValues(checker, expression);
	for (const value of values) {
		const path = value.getSourceFile().fileName;
		if (!(path !== file && posix.dirname(path) === posix.dirname(file))) {
			continue;
		}
		const operations = locations.get(path) ?? new Map<string, Node>();
		operations.set(name.text, member);
		locations.set(path, operations);
	}
	const found: OperationProblem[] = [];
	if (service === undefined || !values.every((value) => tracedOperation(checker, value, span))) {
		found.push({
			message: `Export this operation as Effect.fn("${span}"). Yield dependencies and the caller from the environment; a state factory may capture only owned lifetime state.`,
			node: member,
		});
	}
	if (
		expression !== undefined
		&& values.some((value) => {
			const path = value.getSourceFile().fileName;
			return path === file || posix.dirname(path) !== posix.dirname(file);
		})
	) {
		found.push({
			message: `Keep the ${name.text} operation export in a sibling file beside this service's service.ts, one operation per file.`,
			node: member,
		});
	}
	return found;
}

export function serviceOperationProblems(checker: Checker, config: ObjectLiteralExpression, file: string): readonly OperationProblem[] {
	const id = serviceProperty(config, "id");
	const type = id === undefined ? undefined : typeAt(checker, id);
	const service = type?.isStringLiteralType() ? type.value.split("/").at(-1) : undefined;
	const methods = serviceProperty(config, "methods");
	if (methods === undefined) {
		return [];
	}
	const factory = resolvedValue(checker, methods);
	const records = isFunctionLike(factory) ? returnValues(factory) : [methods];
	const locations: OperationLocations = new Map();
	const findings = records.flatMap((record) => {
		if (record === undefined) {
			return [];
		}
		const object = resolvedValue(checker, record);
		return isObjectLiteralExpression(object)
			? object.properties.flatMap((member) => operationProblems(checker, object, member, service, file, locations))
			: [];
	});
	const shared = [...locations].flatMap(([path, operations]) =>
		operations.size > 1
			? [...operations.values()].map((node) => ({
					message: `Keep one operation export per file beside service.ts. ${posix.basename(path)} holds more than one operation.`,
					node,
				}))
			: [],
	);
	return [...findings, ...shared];
}
