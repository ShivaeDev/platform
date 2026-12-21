import { Result } from "effect";

// URL.parse and URL.canParse are newer than the oldest WebView the projects support.
export function parsedUrl(url: string): URL | undefined {
	return Result.getOrUndefined(Result.try(() => new URL(url)));
}
