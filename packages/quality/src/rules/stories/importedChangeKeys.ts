import {
	type Expression,
	isArrayLiteralExpression,
	isCallExpression,
	isComputedPropertyName,
	isConditionalExpression,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isSpreadElement,
	isStringLiteralLikeNode,
	type Node,
	type ObjectLiteralExpression,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { defineRule } from "#rule.ts";
import { nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Names a change collection or bucket with a literal. Import its owner's declaration and use its name, list, item or bucket key instead.";

const TAKES_KEYS = /(?:invalidateOnCommit|invalidationKeys|readKeys|recordKey|collectionInvalidationKeys|[rR]eactivity\.invalidate(?:Unsafe)?)$/u;

// The names in `{ orders: [1] }`, whose keys are collections.
function recordNames(record: ObjectLiteralExpression): readonly Node[] {
	return record.properties.filter((property) => isPropertyAssignment(property) && !isComputedPropertyName(property.name));
}

// The names in `{ _tag: "Bucket", collection: "orders", field: "owner", value: "alice" }`.
function keyNames(key: ObjectLiteralExpression): readonly Node[] {
	return key.properties.filter(
		(property) =>
			isPropertyAssignment(property) && /^(?:collection|field)$/u.test(property.name.getText()) && isStringLiteralLikeNode(property.initializer),
	);
}

function literalNames(argument: Expression): readonly Node[] {
	const keys = unwrapped(argument);
	if (isConditionalExpression(keys)) {
		return [...literalNames(keys.whenTrue), ...literalNames(keys.whenFalse)];
	}
	if (isArrayLiteralExpression(keys)) {
		return keys.elements.flatMap((key) =>
			isObjectLiteralExpression(key) ? keyNames(key) : literalNames(isSpreadElement(key) ? key.expression : key),
		);
	}
	if (isObjectLiteralExpression(keys)) {
		return recordNames(keys);
	}
	return isStringLiteralLikeNode(keys) ? [keys] : [];
}

function namesChanges(source: Tree): readonly Node[] {
	return nodesWhere(source, isCallExpression).flatMap((call) =>
		TAKES_KEYS.test(call.expression.getText()) ? call.arguments.slice(0, 1).flatMap(literalNames) : [],
	);
}

export const importedChangeKeys = defineRule({
	check: ({ sources }) =>
		syntaxFindings(
			sources.filter(({ text }) => /nvalidat|recordKey|readKeys/u.test(text)),
			namesChanges,
			MESSAGE,
		),
	description:
		"Change collection and bucket names in Reactivity invalidation, SQL invalidateOnCommit and changes key encoders come from their owner's imported declaration. Replace literal array keys, record keys and typed key collection/field names; IDs and bucket values remain application data.",
	id: "boundaries/imported-change-keys",
	registrable: false,
});
