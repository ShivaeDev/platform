import { posix } from "node:path";
import { Effect } from "effect";
import {
	type CallExpression,
	type Expression,
	isBinaryExpression,
	isBindingElement,
	isCallExpression,
	isConditionalExpression,
	isIdentifier,
	isParameterDeclaration,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	isTemplateExpression,
	isVariableDeclaration,
	NodeFlags,
	type SourceFile,
} from "typescript/ast";
import { manifestFiles, readPackageManifest } from "#manifestInventory.ts";
import { isApplication } from "#manifests/entryPoints.ts";
import { isMigrationFile } from "#naming/isMigrationFile.ts";
import { isTestCode } from "#naming/testName.ts";
import { defineRule, type RuleInputs, type SourceFile as Source } from "#rule.ts";
import { nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Puts text into SQL that the database runs as it stands, so a person who can change the text can read or delete every table. Write the query with sql`...` and put each part in its placeholder: a plain value travels apart from the query, sql(name) names a column or a table, and another sql`...` adds a condition; sql.and and sql.or join several. sql.literal takes only text that is written out in the same file.";

const RAW = /^(?:literal|unsafe)$/u;
const REACHES_SQL = /\b(?:SqlClient|Statement)\b/u;
const NAMES_RAW = /\.(?:literal|unsafe)\b/u;

type Values = ReadonlyMap<string, readonly (Expression | undefined)[]>;

// A parameter or a let of the same name has no text here, so its name is never taken for the constant's.
function valuesOf(source: SourceFile): Values {
	const named = nodesWhere(source, (node) => isVariableDeclaration(node) || isParameterDeclaration(node) || isBindingElement(node)).flatMap(
		(node) => {
			const constant = isVariableDeclaration(node) && (node.parent.flags & NodeFlags.Const) === NodeFlags.Const;
			return node.name !== undefined && isIdentifier(node.name) ? [{ name: node.name.text, value: constant ? node.initializer : undefined }] : [];
		},
	);
	return new Map([...Map.groupBy(named, ({ name }) => name)].map(([name, found]) => [name, found.map(({ value }) => value)]));
}

function writtenOut(expression: Expression | undefined, values: Values, above: readonly string[] = []): boolean {
	const value = expression === undefined ? undefined : unwrapped(expression);
	function all(...parts: readonly (Expression | undefined)[]): boolean {
		return parts.every((part) => writtenOut(part, values, above));
	}
	if (value === undefined) {
		return false;
	}
	if (isIdentifier(value)) {
		const found = above.includes(value.text) ? [] : (values.get(value.text) ?? []);
		return found.length > 0 && found.every((initializer) => writtenOut(initializer, values, [...above, value.text]));
	}
	if (isTemplateExpression(value)) {
		return all(...value.templateSpans.map((span) => span.expression));
	}
	if (isConditionalExpression(value)) {
		return all(value.whenTrue, value.whenFalse);
	}
	return isBinaryExpression(value) ? all(value.left, value.right) : isStringLiteralLikeNode(value);
}

function rawTexts(source: SourceFile): readonly CallExpression[] {
	const values = valuesOf(source);
	return nodesWhere(source, isCallExpression).filter(({ arguments: [text], expression }) => {
		const callee = unwrapped(expression);
		return isPropertyAccessExpression(callee) && RAW.test(callee.name.text) && text !== undefined && !writtenOut(text, values);
	});
}

const applicationSources = Effect.fn("RawSql.applicationSources")(function* (inputs: RuleInputs) {
	const manifests = yield* Effect.forEach(manifestFiles(inputs), (path) =>
		Effect.map(readPackageManifest(inputs.readText, path), (manifest) => [posix.dirname(path), isApplication(manifest)] as const),
	);
	const applications = new Map(manifests);
	function inApplication(directory: string): boolean {
		return applications.get(directory) ?? (directory !== "." && inApplication(posix.dirname(directory)));
	}
	function builds({ path, text }: Source): boolean {
		return NAMES_RAW.test(text) && REACHES_SQL.test(text) && !(isTestCode(path) || isMigrationFile(path)) && inApplication(posix.dirname(path));
	}
	return inputs.sources.filter(builds);
});

export const rawSql = defineRule({
	check: (inputs) => Effect.flatMap(applicationSources(inputs), (sources) => syntaxFindings(sources, rawTexts, MESSAGE)),
	description:
		"An application gives sql.unsafe and sql.literal only text that is written out in the same file, so nothing a person sends becomes SQL. Migrations and tests are left alone.",
	id: "boundaries/raw-sql",
});
