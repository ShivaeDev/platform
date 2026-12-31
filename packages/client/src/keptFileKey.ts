import { isRecent } from "#draftAge.ts";

// The last part of a kept file's key is the moment when somebody chose it.
export function fileAddedAt(key: string): number {
	return Number(key.slice(key.lastIndexOf("/") + 1));
}

// A file waits as long as the text beside it, and without a text as long as a text would.
export function fileStays(key: string, texts: readonly string[], now: number): boolean {
	return isRecent(fileAddedAt(key), now) || texts.some((text) => key.startsWith(`${text}/`));
}
