import {
	type Expression,
	isBinaryExpression,
	isCallExpression,
	isNoSubstitutionTemplateLiteral,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isStringLiteralLikeNode,
	isTaggedTemplateExpression,
	isTemplateExpression,
	isVariableDeclaration,
	type Node,
	type SourceFile,
	SyntaxKind,
	type TemplateLiteral,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { FilesystemFailure } from "#inventory/filesystem.ts";
import type { RuleInputs } from "#rule.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

export interface SqlText {
	readonly file: string;
	readonly line: number;
	readonly text: string;
}

const SQL_START =
	/^\s*(?:(?:--[^\n]*\n|\/\*[\s\S]*?\*\/)\s*)*(?:select|with|insert|update|delete|truncate|alter|drop|create|grant|revoke|comment)\b/iu;
const SQL_CALLEE = /^(?:sql|query|execute|exec|raw)(?:\.|$)|\.(?:sql|unsafe|query|execute|exec|raw)$/iu;

function interpolation(node: Expression): string {
	if (isStringLiteralLikeNode(node)) {
		return node.text;
	}
	return isCallExpression(node) && node.arguments.every(isStringLiteralLikeNode)
		? node.arguments
				.filter(isStringLiteralLikeNode)
				.map((argument) => argument.text)
				.join(".")
		: " ? ";
}

function templateText(node: TemplateLiteral): string {
	return isNoSubstitutionTemplateLiteral(node)
		? node.text
		: node.head.text + node.templateSpans.map((span) => interpolation(span.expression) + span.literal.text).join("");
}

function textOf(expression: Expression): string | undefined {
	const node = unwrapped(expression);
	if (isStringLiteralLikeNode(node)) {
		return node.text;
	}
	if (isTemplateExpression(node)) {
		return templateText(node);
	}
	if (isObjectLiteralExpression(node)) {
		const query = node.properties.find((property) => isPropertyAssignment(property) && property.name.getText() === "text");
		return query !== undefined && isPropertyAssignment(query) ? textOf(query.initializer) : undefined;
	}
	if (isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.PlusToken) {
		return `${textOf(node.left) ?? " ? "}${textOf(node.right) ?? " ? "}`;
	}
	return undefined;
}

function queryAt(node: Node, source: SourceFile): string | undefined {
	let text: string | undefined;
	let explicit = false;
	if (isTaggedTemplateExpression(node)) {
		text = templateText(node.template);
		explicit = SQL_CALLEE.test(node.tag.getText(source));
	} else if (isCallExpression(node)) {
		text = node.arguments[0] === undefined ? undefined : textOf(node.arguments[0]);
		explicit = SQL_CALLEE.test(node.expression.getText(source));
	} else if (isVariableDeclaration(node) && node.initializer !== undefined) {
		text = textOf(node.initializer);
	}
	return text !== undefined && (explicit || SQL_START.test(text)) ? text : undefined;
}

function queriesIn(file: string, source: SourceFile): readonly SqlText[] {
	const queries: SqlText[] = [];
	function visit(node: Node): void {
		const text = queryAt(node, source);
		if (text !== undefined) {
			queries.push({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text });
			return;
		}
		if (!isTaggedTemplateExpression(node)) {
			node.forEachChild(visit);
		}
	}
	visit(source);
	return queries;
}

const sqlFile = Effect.fn("Stories.sqlFile")(function* (inputs: RuleInputs, file: string) {
	const text = inputs.sources.find((source) => source.path === file)?.text ?? (yield* inputs.readText(file));
	if (text === undefined) {
		return yield* new FilesystemFailure({ message: `Cannot read SQL file ${file}. Restore the file or repair its read permissions.`, path: file });
	}
	return { file, line: 1, text };
});

export const sqlTexts = Effect.fn("Stories.sqlTexts")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const code = [...(yield* compiler.sourceTrees(inputs.sources))].flatMap(([file, tree]) => queriesIn(file.path, tree));
	const sql = yield* Effect.forEach(
		inputs.files.filter((file) => file.endsWith(".sql")),
		(file) => sqlFile(inputs, file),
		{ concurrency: "unbounded" },
	);
	return [...code, ...sql];
});
