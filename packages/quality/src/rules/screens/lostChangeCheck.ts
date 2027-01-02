import { Effect } from "effect";
import {
	type ArrowFunction,
	type CallExpression,
	type FunctionExpression,
	findAncestor,
	isArrowFunction,
	isCallExpression,
	isExpressionStatement,
	isFunctionExpression,
	isPropertyAssignment,
	type Node,
} from "typescript/ast";
import { type Checker, type Type, TypeFlags } from "typescript/sync";
import { declaredAt, isFunctionLike } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { typeAt } from "#compiler/symbols.ts";
import type { Finding, SourceFile } from "#rule.ts";
import { lastName } from "#rules/stories/lastName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const HANDLES = /\.on\(|\bon[A-Z]\w*:|\b(?:set|goTo)\(/u;
const CHANGES = /^(?:set|goTo)$/u;
const SET_OR_GO_TO = /\/client\/(?:src|dist)\/ui\/Asks\.(?:d\.)?ts$/iu;
const TAKES_ALL = TypeFlags.Any | TypeFlags.Unknown | TypeFlags.Void;
const IS_NOTHING = TAKES_ALL | TypeFlags.Undefined | TypeFlags.Null;

type Handler = ArrowFunction | FunctionExpression;

function isHandler(node: Node | undefined): node is Handler {
	return node !== undefined && (isArrowFunction(node) || isFunctionExpression(node));
}

function handles({ parent }: Handler): boolean {
	if (isCallExpression(parent)) {
		return lastName(parent) === "on";
	}
	return (
		isPropertyAssignment(parent)
		&& [parent, parent.parent.parent].some((named) => isPropertyAssignment(named) && /^on[A-Z]/u.test(named.name.getText()))
	);
}

function parts(type: Type): readonly Type[] {
	return type.isUnionType() ? type.getTypes() : [type];
}

// Where a handler has to give something back, the compiler already refuses one that does not.
function mayBeLeftOut(wanted: Type): boolean {
	const each = parts(wanted);
	return each.some(({ flags }) => flags & TypeFlags.Undefined) && !each.some(({ flags }) => flags & TAKES_ALL);
}

function belongsTo(checker: Checker, handler: Handler, value: Type): boolean {
	const asked = checker.getContextualType(handler);
	return (asked === undefined ? [] : parts(asked))
		.flatMap((type) => type.getCallSignatures())
		.map((signature) => signature.getReturnType())
		.some((wanted) => mayBeLeftOut(wanted) && checker.isTypeAssignableTo(value, wanted));
}

function isLost(checker: Checker, call: CallExpression): boolean {
	const around = findAncestor(call.parent, isFunctionLike);
	const handler = isHandler(around) && handles(around) ? around : undefined;
	const changes = CHANGES.test(lastName(call) ?? "");
	if (!changes && handler === undefined) {
		return false;
	}
	const value = typeAt(checker, call);
	// In the own control of a form, `set` has the type `never`, and so has a function that throws.
	if (value.flags & IS_NOTHING || (!changes && value.flags & TypeFlags.Never)) {
		return false;
	}
	return (changes && declaredAt(value.getSymbol(), SET_OR_GO_TO)) || (handler !== undefined && belongsTo(checker, handler, value));
}

function lostIn(file: ProgramFile, checker: Checker): readonly Finding[] {
	return nodesWhere(file.tree, isExpressionStatement).flatMap(({ expression }) =>
		isCallExpression(expression) && isLost(checker, expression)
			? [
					findingAt(
						file,
						expression,
						`Drops what ${expression.expression.getText()}(…) gives, so that change never happens. Give it back: () => set({ open: true }), or return set({ open: true }) at the end of a block. One set takes several fields, and after them an event or a command.`,
					),
				]
			: [],
	);
}

export function lostChangeCheck() {
	return Effect.succeed({
		checks: ({ text }: SourceFile) => HANDLES.test(text),
		findings: (files: readonly ProgramFile[], { checker }: PackageProgram) => files.flatMap((file) => lostIn(file, checker)),
	});
}
