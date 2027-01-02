import { Effect } from "effect";
import { isCallExpression, isImportDeclaration, isStringLiteral, type Node, SyntaxKind } from "typescript/ast";
import { defineRule } from "#rule.ts";
import { nodesWhere, syntaxFindings } from "#rules/stories/syntax.ts";

const MARKUP_FILE = /\.[jt]sx$/u;
const REACT = /^react(?:-dom)?(?:\/|$)/u;
const INSTEAD =
	"Platform draws every screen with Effect UI, so write it in a .ts file with page or part from @shivaedev/client/ui: https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md";

function importsReact(node: Node): boolean {
	if (!(isStringLiteral(node) && REACT.test(node.text))) {
		return false;
	}
	const { parent } = node;
	return isImportDeclaration(parent) || (isCallExpression(parent) && parent.expression.kind === SyntaxKind.ImportKeyword);
}

export const effectUi = defineRule({
	check: Effect.fn("EffectUi.check")(function* ({ sources }) {
		const markup = sources
			.filter(({ path }) => MARKUP_FILE.test(path))
			.map(({ path }) => ({ file: path, message: `Is a file for React. ${INSTEAD}` }));
		const imports = yield* syntaxFindings(
			sources.filter(({ path, text }) => !MARKUP_FILE.test(path) && text.includes("react")),
			(tree) => nodesWhere(tree, importsReact),
			`Imports React. ${INSTEAD}`,
		);
		return [...markup, ...imports];
	}),
	description: "Every screen is drawn with Effect UI, so no file ends in .tsx or .jsx and none imports react or react-dom.",
	id: "screens/effect-ui",
});
