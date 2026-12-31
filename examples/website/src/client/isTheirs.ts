import type { Rubbed } from "#modules/chalk/shapes.ts";

// The keys of this window's own rubs start with the time when it was opened.
export function isTheirs(openedAt: number) {
	return ({ key }: Pick<typeof Rubbed.Type, "key">) => !key.startsWith(`${openedAt}-`);
}
