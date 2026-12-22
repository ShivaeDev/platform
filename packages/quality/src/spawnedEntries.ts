import { posix } from "node:path";
import { type CallExpression, isCallExpression, isObjectLiteralExpression, type SourceFile as Tree } from "@typescript/native/ast";
import { buildEntryPaths } from "#buildEntryPaths.ts";
import { buildEntryValue, buildOption } from "#buildEntryValue.ts";
import { importedName } from "#importedName.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const COMMANDS = new Set(["spawn", "spawnSync", "execFile", "execFileSync", "fork"]);

function entriesOf({ arguments: given, expression }: CallExpression, cwd: string): readonly string[] {
	const called = importedName(expression);
	if (called === undefined || !/^(?:node:)?child_process$/u.test(called.module) || !COMMANDS.has(called.imported)) {
		return [];
	}
	const [, , last] = given;
	const options = last === undefined ? undefined : buildEntryValue(last);
	const working = options !== undefined && isObjectLiteralExpression(options) ? buildOption(options, "cwd") : undefined;
	const directories = working === undefined ? [cwd] : buildEntryPaths(working, cwd);
	const targets = given.slice(0, 2).flatMap((argument) => buildEntryPaths(argument, cwd));
	return targets.flatMap((target) => directories.map((folder) => posix.resolve(cwd, folder, target)));
}

export function spawnedEntries(tree: Tree, cwd: string): readonly string[] {
	return tree.text.includes("child_process") ? nodesWhere(tree, isCallExpression).flatMap((call) => entriesOf(call, cwd)) : [];
}
