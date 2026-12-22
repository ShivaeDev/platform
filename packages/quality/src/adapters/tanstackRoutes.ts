import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isSpreadAssignment,
	isStringLiteral,
	isStringLiteralLikeNode,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { Schema } from "effect";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const RouterOptions = Schema.Struct({
	routeFileIgnorePattern: Schema.optionalKey(Schema.String),
	routeFileIgnorePrefix: Schema.optionalKey(Schema.String),
	routeFilePrefix: Schema.optionalKey(Schema.String),
	routesDirectory: Schema.optionalKey(Schema.NonEmptyString),
});

export type RouterOptions = typeof RouterOptions.Type;

const OPTIONS = new Set(["routeFileIgnorePattern", "routeFileIgnorePrefix", "routeFilePrefix", "routesDirectory"]);
const PLUGINS = new Set(["default", "tanstackRouter", "TanStackRouterVite"]);
const PACKAGES = new Set(["@tanstack/router-plugin/vite", "@tanstack/router-vite-plugin"]);

function literalOptions(node: Expression | undefined): RouterOptions {
	if (node === undefined) {
		return {};
	}
	if (!isObjectLiteralExpression(node)) {
		throw new Error("Use literal TanStack Router options or move them to tsr.config.json so Quality can read the route folder.");
	}
	const entries = node.properties.flatMap((property): readonly (readonly [string, string])[] => {
		if (isSpreadAssignment(property)) {
			throw new Error("Move spread TanStack Router options to tsr.config.json so Quality can read the route folder.");
		}
		const name = property.name;
		if (name === undefined || !(isIdentifier(name) || isStringLiteral(name)) || !OPTIONS.has(name.text)) {
			return [];
		}
		if (!(isPropertyAssignment(property) && isStringLiteralLikeNode(property.initializer))) {
			throw new Error(`TanStack Router ${name.text} must be a literal string for Quality to read it.`);
		}
		return [[name.text, property.initializer.text]];
	});
	return Schema.decodeUnknownSync(RouterOptions)(Object.fromEntries(entries));
}

export function routerConfig(text: string): RouterOptions {
	return Schema.decodeUnknownSync(Schema.fromJsonString(RouterOptions))(text);
}

export function pluginOptions(viteConfig: Tree): readonly RouterOptions[] {
	const bindings = importBindings(viteConfig);
	return nodesWhere(viteConfig, isCallExpression)
		.filter(({ expression }) => {
			const plugin = isIdentifier(expression) ? bindings.get(expression.text) : undefined;
			return plugin !== undefined && PACKAGES.has(plugin.module) && PLUGINS.has(plugin.imported);
		})
		.map((call) => literalOptions(call.arguments[0]));
}
