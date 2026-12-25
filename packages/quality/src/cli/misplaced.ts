import type { parseArgs } from "node:util";

export const OPTIONS = {
	config: { type: "string" },
	coverage: { type: "boolean" },
	fast: { type: "boolean" },
	full: { type: "boolean" },
	help: { short: "h", type: "boolean" },
	rule: { multiple: true, type: "string" },
} as const;

export type Values = ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>["values"];

type Option = Exclude<keyof Values, "config" | "help">;

const COMMAND_OPTIONS: readonly Option[] = ["coverage", "fast", "full", "rule"];

export const ACCEPTS: Readonly<Record<string, readonly Option[]>> = {
	"baseline prune": [],
	"baseline write": ["rule"],
	ci: ["coverage"],
	fix: [],
	"hooks pre-commit": [],
	lint: ["fast", "full", "rule"],
	setup: [],
};

export function misplaced(name: string, values: Values): string | undefined {
	const option = COMMAND_OPTIONS.find((key) => values[key] !== undefined && !(ACCEPTS[name] ?? []).includes(key));
	const owners = Object.keys(ACCEPTS).filter((owner) => option !== undefined && (ACCEPTS[owner] ?? []).includes(option));
	return option === undefined ? undefined : `--${option} applies only to ${owners.join(" and ")}.`;
}
