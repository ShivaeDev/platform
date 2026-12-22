import ts from "typescript";
import { inAdaptersOrTestSupport } from "#naming/unsafeFolders.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { boundaryReference, moduleBinder } from "#rules/effect/boundaryReference.ts";
import { entryModule } from "#rules/effect/entryModule.ts";
import { parses } from "#rules/parse.ts";

const UNCHECKED_FILE = /\.(?:config|test|spec)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$/u;

const PLATFORM_MODULE = /@effect\/platform-(?:node|bun)\b/u;

const PLATFORM_LAYER = /^@effect\/platform-(?:node|bun)(?:\/[A-Za-z]+)?(?:\.[A-Za-z]+)*\.layer[A-Za-z]*$/u;

const PROVIDE = /^effect(?:\/(?:Effect|Layer)|\.(?:Effect|Layer))\.provide$/u;

const PIPE = /^effect(?:\/Function)?\.pipe$/u;

// A tag is a bare reference into an effect module, such as Path.Path or ChildProcessSpawner.ChildProcessSpawner; a call or a computed Effect is a program, not a lone service.
const SERVICE_TAG = /^effect(?:\/[A-Za-z]+)*(?:\.[A-Z][A-Za-z]*)+$/u;

function bare(node: ts.Node): boolean {
	return ts.isIdentifier(node) || (ts.isPropertyAccessExpression(node) && bare(node.expression));
}

function serviceTag(checker: ts.TypeChecker, node: ts.Node | undefined): boolean {
	return node !== undefined && bare(node) && SERVICE_TAG.test(boundaryReference(checker, node) ?? "");
}

function platformLayer(checker: ts.TypeChecker, node: ts.Node | undefined): node is ts.Expression {
	return node !== undefined && PLATFORM_LAYER.test(boundaryReference(checker, node) ?? "");
}

function provided(checker: ts.TypeChecker, node: ts.Node | undefined): ts.Expression | undefined {
	if (node === undefined || !ts.isCallExpression(node) || !PROVIDE.test(boundaryReference(checker, node.expression) ?? "")) {
		return undefined;
	}
	const [layer] = node.arguments;
	return node.arguments.length === 1 && platformLayer(checker, layer) ? layer : undefined;
}

// Tag.pipe(Effect.provide(layer)), pipe(Tag, Effect.provide(layer)) and Effect.provide(Tag, layer) all build the service inline.
function inlineProvide(checker: ts.TypeChecker, call: ts.CallExpression): { readonly layer: ts.Expression; readonly tag: ts.Expression } | undefined {
	const [first, second] = call.arguments;
	if (ts.isPropertyAccessExpression(call.expression) && call.expression.name.text === "pipe" && serviceTag(checker, call.expression.expression)) {
		const layer = provided(checker, first);
		return layer === undefined ? undefined : { layer, tag: call.expression.expression };
	}
	const callee = boundaryReference(checker, call.expression) ?? "";
	if (PIPE.test(callee) && first !== undefined && serviceTag(checker, first)) {
		const layer = provided(checker, second);
		return layer === undefined ? undefined : { layer, tag: first };
	}
	if (PROVIDE.test(callee) && call.arguments.length === 2 && first !== undefined && serviceTag(checker, first) && platformLayer(checker, second)) {
		return { layer: second, tag: first };
	}
	return undefined;
}

function moduleFindings(checker: ts.TypeChecker, path: string, source: ts.SourceFile): readonly Finding[] {
	if (entryModule(path, source, checker)) {
		return [];
	}
	const found: Finding[] = [];
	function visit(node: ts.Node) {
		const inline = ts.isCallExpression(node) ? inlineProvide(checker, node) : undefined;
		if (inline !== undefined) {
			const tag = inline.tag.getText(source);
			const layer = inline.layer.getText(source);
			found.push({
				file: path,
				line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
				message: `${tag} is built from ${layer} inline, so the code hides that it needs ${tag} and no caller can supply another. Yield ${tag} from the environment and provide ${layer} once at the program's composition root, beside the other platform layers.`,
			});
		}
		ts.forEachChild(node, visit);
	}
	ts.forEachChild(source, visit);
	return found;
}

function checked(file: SourceFile): boolean {
	return parses(file) && !UNCHECKED_FILE.test(file.path) && !inAdaptersOrTestSupport(file.path) && PLATFORM_MODULE.test(file.text);
}

export const inlinePlatformProvide = defineRule({
	check: (inputs) => {
		const { checker, parsed } = moduleBinder(inputs.sources.filter(checked));
		return [...parsed].flatMap(([path, source]) => moduleFindings(checker, path, source));
	},
	description:
		"Core code reads a platform service such as Path, FileSystem or ChildProcessSpawner from Effect's environment instead of building it inline. The rule reports Effect.provide or Layer.provide of an @effect/platform-node or @effect/platform-bun layer applied directly to an Effect service tag: Tag.pipe(Effect.provide(layer)), pipe(Tag, Effect.provide(layer)) and Effect.provide(Tag, layer). Yield the tag and provide the layer once at the program's composition root. A layer provided to a whole program, a call's result or an Effect that does more than read the service is not reported. Entry modules as effect/boundary recognises them, adapters/, test-support/, tests and tool configs are not checked.",
	id: "effect/inline-platform-provide",
	registrable: false,
});
