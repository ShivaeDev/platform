import {
	type Expression,
	type Identifier,
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isVariableStatement,
	type Statement,
	type SourceFile as TypeScriptSourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { lineOf } from "#imports/sites.ts";
import { isTestSupport, testName } from "#naming/testName.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { fixtureWrites } from "#rules/stories/fixtureWrites.ts";
import { unparenthesized } from "#ts7/rules/stories/syntax.ts";

const SETUP_HELPER = /^(?:seed|make|build|setup)(?![a-z])/u;
const STORY_KIT =
	"Name the setup in domain words as traits of the repository's story kit in test-support/, so the test reads as a story: see https://github.com/ShivaeDev/platform/tree/main/packages/quality#story-tests.";

function isTestFile(path: string): boolean {
	return testName(path) !== undefined && !isTestSupport(path);
}

function isFunction(node: Expression | undefined): boolean {
	return node !== undefined && (isArrowFunction(unparenthesized(node)) || isFunctionExpression(unparenthesized(node)));
}

function helpersOf(statement: Statement): readonly Identifier[] {
	if (isFunctionDeclaration(statement)) {
		return statement.name === undefined || statement.body === undefined ? [] : [statement.name];
	}
	if (!isVariableStatement(statement)) {
		return [];
	}
	return statement.declarationList.declarations.flatMap((declaration) =>
		isIdentifier(declaration.name) && isFunction(declaration.initializer) ? [declaration.name] : [],
	);
}

function storySetupIn(file: SourceFile, source: TypeScriptSourceFile): readonly Finding[] {
	const helpers = source.statements
		.flatMap(helpersOf)
		.filter((name) => SETUP_HELPER.test(name.text))
		.map((name) => ({
			file: file.path,
			line: lineOf(source, name),
			message: `Declares the setup helper "${name.text}". ${STORY_KIT}`,
			subject: name.text,
		}));
	const writes = fixtureWrites(source).map(({ call, name }) => ({
		file: file.path,
		line: lineOf(source, call),
		message: `Writes a fixture with ${name}. ${STORY_KIT}`,
		subject: name,
	}));
	return [...helpers, ...writes];
}

export const storySetup = defineRule({
	check: Effect.fn("Stories.check")(function* ({ sources }) {
		const compiler = yield* Compiler;
		const trees = yield* compiler.sourceTrees(sources.filter((file) => isTestFile(file.path)));
		return [...trees].flatMap(([file, tree]) => storySetupIn(file, tree));
	}),
	description:
		"A test reads as a story over the domain words of the repository's story kit in test-support/. It names its setup as traits instead of declaring seed, make, build or setup helpers or writing fixture files.",
	id: "tests/story-setup",
});
