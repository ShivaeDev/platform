import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isStringLiteralLikeNode,
	type StringLiteralLikeNode,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { readModules } from "#compiler/readModules.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

function definitionId(node: Expression | undefined): Expression | undefined {
	if (node === undefined || !isObjectLiteralExpression(node)) {
		return undefined;
	}
	const property = node.properties.find(
		(member) => isPropertyAssignment(member) && (isIdentifier(member.name) || isStringLiteralLikeNode(member.name)) && member.name.text === "id",
	);
	return property !== undefined && isPropertyAssignment(property) ? property.initializer : undefined;
}

function literalId(checker: Checker, call: CallExpression, ownPackage: boolean): StringLiteralLikeNode | undefined {
	const callee = isCallExpression(call.expression) && call.expression.arguments.length === 0 ? call.expression.expression : call.expression;
	const reference = boundaryReference(checker, callee) ?? "";
	let id = call.arguments[0];
	if (
		(ownPackage && reference === "#defineService.ts.defineService")
		|| /^@shivaedev\/service\/defineService(?:\.ts)?\.defineService$/u.test(reference)
	) {
		id = definitionId(id);
	} else if (
		!(
			/^effect(?:\.Context|\/Context)\.(?:Service|Reference)$/u.test(reference)
			|| /^(?:effect\/(?:unstable\/)?rpc(?:\.RpcMiddleware|\/RpcMiddleware)|@effect\/rpc(?:\.RpcMiddleware|\/RpcMiddleware))\.(?:Service|Tag)$/u.test(
				reference,
			)
		)
	) {
		return undefined;
	}
	return id !== undefined && isStringLiteralLikeNode(id) ? id : undefined;
}

function wrongIds(checker: Checker, file: ProgramFile, prefix: string): readonly Finding[] {
	return nodesWhere(file.tree, isCallExpression)
		.flatMap((call) => literalId(checker, call, prefix === "@shivaedev/service/") ?? [])
		.filter((id) => !id.text.startsWith(prefix))
		.map((id) =>
			findingAt(
				file,
				id,
				`Service id ${JSON.stringify(id.text)} must start with ${JSON.stringify(prefix)}. Prefix the id with its package name and update references to that id.`,
			),
		);
}

const NAMES_SERVICE = /Service|Reference|Tag/u;

export const serviceIdFindings = Effect.fn("ServiceIds.serviceIdFindings")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	const prefixes = new Map(
		inputs.sources.flatMap(({ path, text }) => {
			const owner = path.startsWith("packages/") && NAMES_SERVICE.test(text) ? packageOf(packages, path) : undefined;
			return owner === undefined ? [] : [[path, `${owner.name}/`] as const];
		}),
	);
	return yield* readModules(
		inputs.root,
		inputs.sources.filter(({ path }) => prefixes.has(path)),
		(files, { checker }) => files.flatMap((file) => wrongIds(checker, file, prefixes.get(file.path) ?? "")),
	);
});
