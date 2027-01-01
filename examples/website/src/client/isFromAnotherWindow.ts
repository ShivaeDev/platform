import type { SavedWiperPath } from "#modules/chalk/shapes.ts";

// The server returns the wiper paths of every visitor, also those that this browser window drew itself. Their keys start with the time when the
// window was opened.
export function isFromAnotherWindow(openedAtMs: number) {
	return ({ key }: Pick<typeof SavedWiperPath.Type, "key">) => !key.startsWith(`${openedAtMs}-`);
}
