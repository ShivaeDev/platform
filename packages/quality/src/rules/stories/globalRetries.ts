import {
	type Expression,
	isAccessExpression,
	isCallExpression,
	isIdentifier,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isStringLiteralLikeNode,
	isTaggedTemplateExpression,
	type Node,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { lineOf } from "#imports/sites.ts";
import { isTestCode } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { memberName, nodesWhere, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	"Retries tests, which hides that one of them is flaky. Remove the retry and find out why the test fails now and then: what it waits for, what it shares with another test, or what it reads from the clock. If the run has to repeat a failed test, `vitest-rerun --reruns` does it and records the flake.";
const REGISTRARS: ReadonlySet<string | undefined> = new Set(["it", "test", "describe", "suite"]);
const RUNNER_CONFIG = /(?:^|\/)vite(?:st)?\.[^/]*$/u;
const SCRIPTS = /(?:^|\/)package\.json$|\.(?:sh|ya?ml)$/u;
const RETRIED_RUN = /\bvitest\b.*\s--retry\b/u;
const RETRY_COMMAND = /^[^("'\n]*\bvitest\b.*\s--retry\b/u;
const RETRY_FLAG = /^--retry(?:=|$)/u;

function registers(callee: Expression): boolean {
	const node = unwrapped(callee);
	if (isCallExpression(node)) {
		return registers(node.expression);
	}
	if (isTaggedTemplateExpression(node)) {
		return registers(node.tag);
	}
	return isAccessExpression(node) ? REGISTRARS.has(memberName(node)) || registers(node.expression) : isIdentifier(node) && REGISTRARS.has(node.text);
}

function named(node: Node, name: string): boolean {
	return (
		(isPropertyAssignment(node) || isShorthandPropertyAssignment(node))
		&& (isIdentifier(node.name) || isStringLiteralLikeNode(node.name))
		&& node.name.text === name
	);
}

function retryOption(node: Node, path: string): boolean {
	const holder = node.parent?.parent;
	return (
		named(node, "retry")
		&& (isCallExpression(holder) ? isTestCode(path) && registers(holder.expression) : RUNNER_CONFIG.test(path) && named(holder, "test"))
	);
}

function retryFlag(node: Node, text: string): boolean {
	return isStringLiteralLikeNode(node) && (RETRY_COMMAND.test(node.text) || (RETRY_FLAG.test(node.text) && text.includes("vitest")));
}

export const globalRetries = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const compiler = yield* Compiler;
		const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => text.includes("retry")));
		const written = [...trees].flatMap(([{ path, text }, tree]) =>
			nodesWhere(tree, (node) => retryOption(node, path) || retryFlag(node, text)).map((node) => ({
				file: path,
				line: lineOf(tree, node),
				message: MESSAGE,
			})),
		);
		const scripts = yield* Effect.forEach(
			inputs.files.filter((file) => SCRIPTS.test(file)),
			(file) =>
				Effect.map(inputs.readText(file), (text = "") =>
					text.split("\n").flatMap((line, index) => (RETRIED_RUN.test(line) ? [{ file, line: index + 1, message: MESSAGE }] : [])),
				),
			{ concurrency: 16 },
		);
		return [...written, ...scripts.flat()];
	}),
	description: "No test, suite, story, Vitest config or test script retries a failed test: a flaky test is repaired.",
	id: "tests/global-retries",
});
