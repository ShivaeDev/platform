import { resolve } from "node:path";
import { parseArgs } from "node:util";

export interface RerunOptions {
	readonly cwd: string;
	readonly outputDir: string;
	readonly reruns: number | undefined;
	readonly vitestArgs: readonly string[];
}

const OPTIONS = {
	"output-dir": { default: "test-results", type: "string" },
	"reruns": { type: "string" },
} as const;

export function parseOptions(args: readonly string[], cwd: string): RerunOptions | undefined {
	const { tokens, values } = parseArgs({ allowPositionals: true, args: [...args], options: OPTIONS, strict: false, tokens: true });
	const own = new Set(
		tokens.flatMap((token) => {
			if (token.kind === "option" && token.name in OPTIONS) {
				return token.inlineValue === false ? [token.index, token.index + 1] : [token.index];
			}
			return token.kind === "option-terminator" ? [token.index] : [];
		}),
	);
	const { "output-dir": outputDir, reruns } = values;
	if (typeof outputDir !== "string" || (reruns !== undefined && !/^\d+$/u.test(String(reruns)))) {
		return undefined;
	}
	return {
		cwd,
		outputDir: resolve(cwd, outputDir),
		reruns: reruns === undefined ? undefined : Number(reruns),
		vitestArgs: args.filter((_, index) => !own.has(index)),
	};
}
