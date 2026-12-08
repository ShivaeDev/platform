import ts from "typescript";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { boundaryReference, moduleBinder } from "#rules/effect/boundaryReference.ts";
import { parses } from "#rules/parse.ts";

const CORS = /^effect\/http(?:\.HttpMiddleware|\/HttpMiddleware)\.cors$/u;

// The application host is the one place that answers CORS, from the session policy's origins.
const HOST_CORS = /(?:^|\/)packages\/server\/src\/hostCors\.ts$/u;

function moduleFindings(checker: ts.TypeChecker, path: string, source: ts.SourceFile): readonly Finding[] {
	const found: Finding[] = [];
	function visit(node: ts.Node) {
		if (ts.isCallExpression(node) && CORS.test(boundaryReference(checker, node.expression) ?? "")) {
			found.push({
				file: path,
				line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
				message:
					"HttpMiddleware.cors answers CORS beside the host, so this route's origins can drift from the session policy. Delete it: appHost answers CORS for every route it serves, from identity's trustedOrigins and the auth declaration's nativeOrigins.",
			});
		}
		ts.forEachChild(node, visit);
	}
	ts.forEachChild(source, visit);
	return found;
}

function checked(file: SourceFile): boolean {
	return parses(file) && !HOST_CORS.test(file.path) && file.text.includes("cors");
}

export const hostCors = defineRule({
	check: (inputs) => {
		const { checker, parsed } = moduleBinder(inputs.sources.filter(checked));
		return [...parsed].flatMap(([path, source]) => moduleFindings(checker, path, source));
	},
	description:
		"appHost answers CORS for everything it serves, from the session policy's trusted and native origins, so no route answers CORS itself. The rule reports every call of Effect's HttpMiddleware.cors, imported from effect/http or effect/http/HttpMiddleware, in any file, tests and kits included. Delete the call and list the origin in identity's trustedOrigins or the auth declaration's nativeOrigins. Only the server package's hostCors.ts is not checked.",
	id: "effect/host-cors",
	registrable: false,
});
