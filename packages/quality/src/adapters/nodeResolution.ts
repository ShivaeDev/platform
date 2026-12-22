import { createRequire } from "node:module";

// The compiler resolves modules it can read. A stylesheet, an image or a program without an extension is a file only Node finds.
export function nodeResolution(specifier: string, from: string): string | undefined {
	try {
		return createRequire(from).resolve(specifier);
	} catch {
		return undefined;
	}
}
