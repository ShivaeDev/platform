import { type CallExpression, isArrowFunction, isFunctionExpression, isPropertyAccessExpression } from "@typescript/native/ast";
import { type Checker, TypeFlags } from "@typescript/native/sync";
import { asymmetricMatcher } from "#asymmetricMatcher.ts";
import { signatureAt, typeAt } from "#compiler/symbols.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

const READ_METHODS = new Set([
	"at",
	"concat",
	"endsWith",
	"entries",
	"every",
	"filter",
	"find",
	"findIndex",
	"flat",
	"flatMap",
	"get",
	"has",
	"includes",
	"indexOf",
	"join",
	"keys",
	"lastIndexOf",
	"map",
	"match",
	"reduce",
	"replace",
	"slice",
	"some",
	"split",
	"startsWith",
	"substring",
	"toLowerCase",
	"toUpperCase",
	"trim",
	"values",
]);

const LIBRARY = /\/lib\.[^/]*\.d\.ts$/u;

// A call that only reads: an asymmetric matcher, or a method of the language's own values that receives no function kept elsewhere.
export function readCall(call: CallExpression, checker: Checker): boolean {
	if (asymmetricMatcher(call, checker)) {
		return true;
	}
	const target = unwrapped(call.expression);
	return (
		isPropertyAccessExpression(target)
		&& READ_METHODS.has(target.name.text)
		&& LIBRARY.test(signatureAt(checker, call)?.declaration?.path ?? "")
		&& call.arguments.every((argument) => {
			if (isArrowFunction(argument) || isFunctionExpression(argument)) {
				return true;
			}
			const type = typeAt(checker, argument);
			return (type.flags & (TypeFlags.Any | TypeFlags.Unknown)) === 0 && type.getCallSignatures().length === 0;
		})
	);
}
