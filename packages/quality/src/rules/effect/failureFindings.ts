import {
	type CallExpression,
	isCallExpression,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isSpreadAssignment,
	type Node,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { effectName, type FailureOperation, failureOperations, fileSystemCall } from "#rules/effect/failureOperations.ts";
import { successRecovery, translatesFailure } from "#rules/effect/successRecovery.ts";

interface FailureFinding {
	readonly message: string;
	readonly node: Node;
}

function unboundedRetry(node: CallExpression): boolean {
	const options = node.arguments.at(-1);
	if (options === undefined || !isObjectLiteralExpression(options)) {
		return false;
	}
	const names = new Set(
		options.properties.flatMap((property) => (isSpreadAssignment(property) ? [] : [property.name.getText().replaceAll(/["']/gu, "")])),
	);
	return names.has("while") && !names.has("times") && !names.has("schedule") && !options.properties.some(isSpreadAssignment);
}

function readsRow({ node }: FailureOperation): boolean {
	return isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.name.text === "findById";
}

function operationFailure(checker: Checker, operation: FailureOperation, before: readonly FailureOperation[]): string | undefined {
	if (["option", "orElseSucceed"].includes(operation.name) && before.some((part) => fileSystemCall(checker, part.node))) {
		return "FileSystem failure becomes absence or success. Catch a named reason such as NotFound, re-fail other errors, or return an explicit unavailable state.";
	}
	if (operation.name === "option" && before.length === 1 && before.every(readsRow)) {
		return "A failed or unreadable read counts as a missing row. Use Effect.catchNoSuchElement: it gives an Option too and keeps the other failures.";
	}
	if (/^fork(?:Scoped|In|Detach|Child)?$/u.test(operation.name)) {
		const names = before.map((part) => part.name);
		const forever = names.indexOf("forever");
		if (forever !== -1 && names.indexOf("orDie", forever + 1) !== -1) {
			return "Forked forever loop dies on failure. Catch a named reason within each iteration and wait on backoff(first, maximum) from @shivaedev/errors/backoff.ts before the next one, or expose an explicit unavailable state and supervise termination.";
		}
	}
	return undefined;
}

function storyReadout(checker: Checker, name: string | undefined, handler: Node, testSupport: boolean): boolean {
	return testSupport && name === "catch" && translatesFailure(checker, handler);
}

export function failureFindings(checker: Checker, node: CallExpression, testSupport: boolean): readonly FailureFinding[] {
	const findings: FailureFinding[] = [];
	const name = effectName(checker, node.expression);
	if (name === "retry" && unboundedRetry(node)) {
		findings.push({
			message:
				"Retry has while without times or schedule. Use a Schedule that paces retries. Use backoff(first, maximum) from @shivaedev/errors/backoff.ts without a count for a reconnect loop that must not stop; preserve the typed failure when retries end.",
			node,
		});
	}
	const handler = node.arguments.at(-1);
	if (
		(name === "catch" || name === "catchCause")
		&& handler !== undefined
		&& successRecovery(checker, handler)
		&& !storyReadout(checker, name, handler, testSupport)
	) {
		findings.push({
			message:
				"Catch turns every failure into success. Catch a named reason with catchTag or catchIf, collect failures with Effect.validate or Effect.partition, or model an unavailable state.",
			node,
		});
	}
	const operations = failureOperations(checker, node);
	for (const [index, operation] of operations.entries()) {
		const message = operationFailure(checker, operation, operations.slice(0, index));
		if (message !== undefined) {
			findings.push({ message, node: operation.node });
		}
	}
	return findings;
}
