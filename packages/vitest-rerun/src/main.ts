import { Console, Effect } from "effect";
import { parseOptions } from "#adapters/options.ts";
import { rerun } from "#rerun.ts";

const USAGE = "vitest-rerun [--reruns <whole number>] [--output-dir <directory>] [--] [vitest run arguments]";

export function main(args: readonly string[], cwd: string) {
	const options = parseOptions(args, cwd);
	return options === undefined ? Effect.as(Console.error(`Usage: ${USAGE}`), 2) : rerun(options);
}
