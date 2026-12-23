import { posix } from "node:path";
import { isIdentifier, isPropertyAccessExpression, isVariableDeclaration, type Node } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { testName } from "#naming/testName.ts";
import { constructed } from "#rules/stories/constructed.ts";
import type { ImportBindings } from "#rules/stories/importBindings.ts";
import { lastName } from "#rules/stories/lastName.ts";
import { readsService } from "#rules/stories/readsService.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

export interface EngineEscape {
	readonly node: Node;
	readonly reason: string;
}

// `const sql = yield* SqlClient.SqlClient` that only wraps kit verbs in `sql.withTransaction`
function wrapsTransaction(node: Node, body: Node): boolean {
	const binding = node.parent.parent;
	if (!(isVariableDeclaration(binding) && isIdentifier(binding.name))) {
		return false;
	}
	const { name } = binding;
	return nodesWhere(body, isIdentifier)
		.filter((use) => use !== name && use.text === name.text)
		.every(({ parent }) => isPropertyAccessExpression(parent) && parent.name.text === "withTransaction");
}

// `orders.spec.ts` tells what the constructors of `orders.ts` build.
function isSubject(from: string, spec: string): boolean {
	const name = testName(spec);
	return name !== undefined && from.endsWith(`/${posix.join(name.folder, name.stem)}${name.extension}`);
}

export function engineEscapes(body: Node, checker: Checker, bindings: ImportBindings, spec: string) {
	const escapes = new Map<string, Node>();
	let drivesSubject = false;
	function report(node: Node, reason: string): void {
		escapes.set(reason, escapes.get(reason) ?? node);
	}
	for (const node of nodesWhere(body, () => true)) {
		const from = constructed(node, checker, bindings);
		const service = readsService(node, checker);
		if (isPropertyAccessExpression(node) && node.name.text === "engine" && lastName(node.expression) === "story") {
			report(node, "Reads story.engine");
		} else if ((from !== undefined && isSubject(from, spec)) || (service && wrapsTransaction(node, body))) {
			drivesSubject = true;
		} else if (service) {
			report(node, "Reads a raw service handle");
		} else if (from !== undefined) {
			report(node, "Calls a production constructor");
		}
	}
	return { drivesSubject, escapes: [...escapes].map(([reason, node]): EngineEscape => ({ node, reason })) };
}
