import { resolve } from "node:path";
import { expect, it } from "vitest";
import { parseOptions } from "#adapters/options.ts";

const CWD = resolve("/app");
const DEFAULTS = { cwd: CWD, outputDir: resolve(CWD, "test-results"), reruns: undefined, vitestArgs: [] };

it.each([
	{ args: [], expected: DEFAULTS },
	{ args: ["--reruns", "2", "--output-dir", "reports"], expected: { ...DEFAULTS, outputDir: resolve(CWD, "reports"), reruns: 2 } },
	{ args: ["--output-dir=reports", "--reruns=0"], expected: { ...DEFAULTS, outputDir: resolve(CWD, "reports"), reruns: 0 } },
	{
		args: ["cart.spec.ts:12", "--reruns", "2", "--project", "unit", "--coverage", "--shard=1/8", "-t", "a b"],
		expected: { ...DEFAULTS, reruns: 2, vitestArgs: ["cart.spec.ts:12", "--project", "unit", "--coverage", "--shard=1/8", "-t", "a b"] },
	},
	{
		args: ["--reruns", "2", "--", "--reruns", "3", "--output-dir=x", "--", "a b.spec.ts"],
		expected: { ...DEFAULTS, reruns: 2, vitestArgs: ["--reruns", "3", "--output-dir=x", "--", "a b.spec.ts"] },
	},
	{ args: ["--reruns"], expected: undefined },
	{ args: ["--reruns=-1"], expected: undefined },
	{ args: ["--reruns", "1.5"], expected: undefined },
	{ args: ["--reruns", "--coverage"], expected: undefined },
	{ args: ["--output-dir"], expected: undefined },
])("$args gives $expected", ({ args, expected }) => {
	expect(parseOptions(args, CWD)).toStrictEqual(expected);
});
