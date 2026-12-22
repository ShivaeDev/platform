import { posix } from "node:path";
import {
	type CallExpression,
	type Expression,
	type Identifier,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	isTypeNode,
	isVariableDeclaration,
	isYieldExpression,
	type NewExpression,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import type { BodyReference } from "#bodyReference.ts";
import { bodyReferences } from "#bodyReferences.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { isTestSupport, testName } from "#naming/testName.ts";
import { engineOf } from "#rules/stories/engineOf.ts";
import { serviceAccess } from "#serviceAccess.ts";
import { storyBody } from "#storyBody.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

export interface EngineEscape {
	readonly node: Node;
	readonly reason: string;
}

function production({ file, module }: BodyReference): boolean {
	return (
		!(isTestSupport(file ?? module) || module.startsWith("@shivaedev/test"))
		&& (/^[.#/]/u.test(module)
			|| module.startsWith("@shivaedev/")
			|| engineOf({ kind: "external", package: module, specifier: module }) !== undefined)
	);
}

function constructorTest(file: string, reference: BodyReference): boolean {
	const name = testName(file);
	const target = reference.file ?? posix.join(posix.dirname(file), reference.module);
	return name !== undefined && target.endsWith(`/${posix.join(name.folder, name.stem)}${name.extension}`);
}

function constructorCall(node: CallExpression | NewExpression, called: BodyReference): boolean {
	const name = called.path.at(-1) ?? "";
	return (
		called.kind === "import"
		&& production(called)
		&& (isNewExpression(node) || /^(?:(?:make|create|build)[A-Z]|make$|create$|build$|defineService$|layer(?:$|[A-Z]))/u.test(name))
	);
}

export function engineEscapes(body: Expression, checker: Checker, file: string) {
	const declaration = storyBody(body, checker);
	if (!(declaration !== undefined && "body" in declaration && declaration.body !== undefined)) {
		return { drivesSubject: false, escapes: [] };
	}
	const reference = bodyReferences(declaration, checker);
	const block = declaration.body;
	const escapes: EngineEscape[] = [];
	let drivesSubject = false;
	function transactionHandle(node: Node, value: BodyReference): boolean {
		if (!((value.module === "effect/sql/SqlClient" || value.module === "effect/sql") && value.path.at(-1) === "SqlClient")) {
			return false;
		}
		const yielded = node.parent;
		const binding = yielded.parent;
		if (!(isYieldExpression(yielded) && isVariableDeclaration(binding) && isIdentifier(binding.name))) {
			return false;
		}
		const name = binding.name;
		const symbol = symbolAt(checker, name);
		const uses: Identifier[] = [];
		function collect(current: Node): void {
			if (isIdentifier(current) && current !== name && symbolAt(checker, current) === symbol) {
				uses.push(current);
			}
			current.forEachChild(collect);
		}
		collect(block);
		return (
			uses.length > 0
			&& uses.every(
				(use) =>
					(isPropertyAccessExpression(use.parent) || isElementAccessExpression(use.parent))
					&& use.parent.expression === use
					&& memberName(use.parent) === "withTransaction",
			)
		);
	}
	function accessReason(node: Node): string | undefined {
		const value = reference(node);
		if (value?.kind === "told" && value.path[0] === "story" && value.path[1] === "engine") {
			return "Reads story.engine";
		}
		if (value === undefined || !serviceAccess(node, value, reference)) {
			return undefined;
		}
		if (transactionHandle(node, value)) {
			drivesSubject = true;
			return undefined;
		}
		return "Reads a raw service handle";
	}
	function checkConstructor(node: CallExpression | NewExpression): void {
		const called = reference(unwrapped(node.expression));
		if (called === undefined || !constructorCall(node, called)) {
			return;
		}
		if (constructorTest(file, called)) {
			drivesSubject = true;
		} else {
			escapes.push({ node, reason: "Calls a production constructor" });
		}
	}
	function visit(node: Node): void {
		if (isTypeNode(node)) {
			return;
		}
		if (isIdentifier(node) || isPropertyAccessExpression(node) || isElementAccessExpression(node)) {
			const reason = accessReason(node);
			if (reason !== undefined) {
				escapes.push({ node, reason });
				return;
			}
		}
		if (isCallExpression(node) || isNewExpression(node)) {
			checkConstructor(node);
		}
		node.forEachChild(visit);
	}
	visit(declaration.body);
	return { drivesSubject, escapes: escapes.filter((found, index) => escapes.findIndex((other) => other.reason === found.reason) === index) };
}
