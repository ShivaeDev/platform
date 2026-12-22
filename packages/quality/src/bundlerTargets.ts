import { posix } from "node:path";
import {
	type CallExpression,
	type Expression,
	isArrayLiteralExpression,
	isArrowFunction,
	isCallExpression,
	isFunctionExpression,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	type Node,
	type ObjectLiteralExpression,
	type SignatureDeclaration,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { buildEntryPaths } from "#buildEntryPaths.ts";
import { type BuildBindings, buildEntryValue, buildOption } from "#buildEntryValue.ts";
import { buildArguments, buildHelper } from "#buildHelper.ts";
import type { BuildModules } from "#buildModules.ts";
import { bundlerExternals } from "#bundlerExternals.ts";
import { isFunctionLike } from "#compiler/nodes.ts";
import { importedName } from "#importedName.ts";
import { mappedBuildBindings } from "#mappedBuildBindings.ts";

const ESBUILD = new Set(["build", "buildSync", "context"]);

function entryOption(callee: Expression): string | undefined {
	if (isPropertyAccessExpression(callee) && callee.expression.getText() === "Bun" && callee.name.text === "build") {
		return "entrypoints";
	}
	const bundler = importedName(callee);
	if (bundler?.module === "rolldown" && ["build", "watch"].includes(bundler.imported)) {
		return "input";
	}
	return bundler?.module === "esbuild" && ESBUILD.has(bundler.imported) ? "entryPoints" : undefined;
}

export interface BundlerTargets {
	readonly entries: readonly string[];
	readonly externals: readonly string[];
}

interface BuildConfig {
	readonly option: string;
	readonly options: ObjectLiteralExpression;
}

function buildConfigs(call: CallExpression, bindings: BuildBindings): readonly BuildConfig[] {
	const option = entryOption(call.expression);
	const [argument] = call.arguments;
	const value = argument === undefined ? undefined : buildEntryValue(argument, bindings);
	if (option === undefined || value === undefined) {
		return [];
	}
	const configs = option === "input" && isArrayLiteralExpression(value) ? value.elements : [value];
	return configs.flatMap((config) => {
		const options = buildEntryValue(config, bindings);
		return isObjectLiteralExpression(options) ? [{ option, options }] : [];
	});
}

function configuredEntries({ option, options }: BuildConfig, cwd: string, bindings: BuildBindings): readonly string[] {
	const directory = buildOption(options, "absWorkingDir");
	const working = directory === undefined ? cwd : buildEntryPaths(directory, cwd, bindings)[0];
	const entries = working === undefined ? undefined : buildOption(options, option);
	return entries === undefined || working === undefined
		? []
		: buildEntryPaths(entries, cwd, bindings).map((path) => posix.resolve(cwd, working, path));
}

export function bundlerTargets(tree: Tree, cwd: string, modules: BuildModules): BundlerTargets {
	const entries: string[] = [];
	const externals: string[] = [];
	// A function runs where it is called, so only a callback is read where it stands.
	function visitCallback(node: SignatureDeclaration, bindings: BuildBindings, active: ReadonlySet<Node>): void {
		const { parent } = node;
		if ((isArrowFunction(node) || isFunctionExpression(node)) && isCallExpression(parent) && parent.arguments.includes(node)) {
			for (const mapped of mappedBuildBindings(node, bindings, modules)) {
				visit(node.body, mapped, active);
			}
		}
	}
	function visitCall(node: CallExpression, bindings: BuildBindings, active: ReadonlySet<Node>): void {
		for (const config of buildConfigs(node, bindings)) {
			entries.push(...configuredEntries(config, cwd, bindings));
			externals.push(...bundlerExternals(config.options, bindings, modules));
		}
		const helper = buildHelper(node, modules, bindings);
		if (helper?.body !== undefined && !active.has(helper)) {
			entries.push(helper.getSourceFile().fileName);
			visit(helper.body, buildArguments(helper, node, bindings), new Set([...active, helper]));
		}
	}
	function visit(node: Node, bindings: BuildBindings, active: ReadonlySet<Node>): void {
		if (isFunctionLike(node)) {
			visitCallback(node, bindings, active);
			return;
		}
		if (isCallExpression(node)) {
			visitCall(node, bindings, active);
		}
		node.forEachChild((child) => visit(child, bindings, active));
	}
	visit(tree, new Map(), new Set());
	return { entries, externals };
}
