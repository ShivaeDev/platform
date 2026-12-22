import { isTaggedTemplateExpression, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { declaredAt } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { typeAt } from "#compiler/symbols.ts";
import type { Finding, RuleInputs, SourceFile } from "#rule.ts";
import { SQL_ROW_CAST } from "#rules/suppressions/hiddenCast.ts";
import { readonlyWrite, writeCandidate } from "#rules/suppressions/readonlyWrite.ts";
import { skipsUnsafeFolder } from "#rules/unsafeFindings.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const NATIVE_SQL = /(?:^|\/)effect\/(?:src|dist(?:\/[^/]+)?)\/sql\/(?:SqlClient|Statement)\.(?:d\.)?ts$/iu;

function typedNodes(tree: Tree): readonly Node[] {
	return nodesWhere(
		tree,
		(node) => writeCandidate(node) || (isTaggedTemplateExpression(node) && Boolean(node.typeArguments?.length) && node.tag.getText() !== "sql"),
	);
}

function typedCast(node: Node, checker: Checker): string | undefined {
	if (isTaggedTemplateExpression(node)) {
		return declaredAt(typeAt(checker, node.tag).getSymbol(), NATIVE_SQL) ? SQL_ROW_CAST : undefined;
	}
	return readonlyWrite(node, checker);
}

function typedCasts(files: readonly ProgramFile[], compiled: PackageProgram): readonly Finding[] {
	return files.flatMap((file) =>
		typedNodes(file.tree).flatMap((node) => {
			const message = typedCast(node, compiled.checker);
			return message === undefined ? [] : [findingAt(file, node, message)];
		}),
	);
}

export function typedCastCheck(inputs: RuleInputs) {
	return Effect.succeed({ checks: ({ path }: SourceFile) => !skipsUnsafeFolder(inputs, path), findings: typedCasts });
}
