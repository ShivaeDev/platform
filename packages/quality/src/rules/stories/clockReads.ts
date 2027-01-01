import {
	type Identifier,
	isBinaryExpression,
	isCallExpression,
	isIdentifier,
	isNewExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
	SyntaxKind,
} from "typescript/ast";
import { calledName } from "#rules/stories/calledName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const READS = /^(?:Clock\.currentTime(?:Millis|Nanos)|DateTime\.(?:isFuture|isPast|now|nowAsDate|nowInCurrentZone))$/u;
const KEEPS_MOMENT = /^(?:Date|Math\.\w+|String|DateTime\.(?:add(?:Duration)?|format\w*|to\w+))$/u;
const COUNTS: ReadonlySet<SyntaxKind> = new Set([SyntaxKind.AsteriskToken, SyntaxKind.PlusToken, SyntaxKind.SlashToken]);
const COMPARES = /^(?:gte?|lte?)$/u;

function readsClock(node: Node): boolean {
	return isPropertyAccessExpression(node) && isIdentifier(node.expression) && READS.test(`${node.expression.text}.${node.name.text}`);
}

function usesOf({ text }: Identifier, code: Node): readonly Node[] {
	return nodesWhere(code, isIdentifier).filter(
		(use) => use.text === text && !((isPropertyAccessExpression(use.parent) || isVariableDeclaration(use.parent)) && use.parent.name === use),
	);
}

function countsBack(moment: Node): boolean {
	const { parent } = moment;
	if (isBinaryExpression(parent)) {
		return parent.operatorToken.kind === SyntaxKind.MinusToken && parent.left === moment;
	}
	return isCallExpression(parent) && calledName(parent) === "DateTime.subtract" && parent.arguments[0] === moment;
}

// What around a moment still holds that moment, such as new Date(now) and now + WEEK.
function holdsMoment(node: Node): boolean {
	if (isCallExpression(node) && calledName(node) === "Effect.map") {
		return KEEPS_MOMENT.test(node.arguments[1]?.getText() ?? "");
	}
	if (isCallExpression(node) || isNewExpression(node)) {
		return KEEPS_MOMENT.test(calledName(node) ?? "");
	}
	return (isBinaryExpression(node) && COUNTS.has(node.operatorToken.kind)) || isYieldExpression(node) || isParenthesizedExpression(node);
}

// A window such as the last seven days moves all the time, and nobody misses the moment at which an old row leaves it. A moment that
// is written down, such as fetchedAt, stays true.
function staysTrue(moment: Node, code: Node): boolean {
	const { parent } = moment;
	if (isPropertyAssignment(parent) || isShorthandPropertyAssignment(parent)) {
		return !COMPARES.test(parent.name.getText());
	}
	if (isVariableDeclaration(parent)) {
		const uses = isIdentifier(parent.name) ? usesOf(parent.name, code) : [];
		return uses.length > 0 && uses.every((use) => staysTrue(use, code));
	}
	return countsBack(moment) || (holdsMoment(parent) && staysTrue(parent, code));
}

export function clockReads(code: Node): readonly Node[] {
	return nodesWhere(code, readsClock).filter((read) => !staysTrue(read, code));
}
