import { posix } from "node:path";

export function foldersAbove(path: string): readonly string[] {
	const folder = posix.dirname(path);
	return folder === "." ? [] : [folder, ...foldersAbove(folder)];
}
