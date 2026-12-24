import { SOURCE_EXTENSIONS } from "#inventory/sourceExtensions.ts";

export function isSource(path: string): boolean {
	return SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension));
}
