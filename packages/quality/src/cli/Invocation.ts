import type { Launch } from "#hooks/command.ts";

export interface Invocation {
	readonly cwd: string;
	readonly launch: Launch;
}
