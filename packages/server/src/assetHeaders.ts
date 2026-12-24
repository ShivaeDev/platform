import { Effect, Path } from "effect";

const documentHeaders = { "content-security-policy": "frame-ancestors 'none'", "x-frame-options": "DENY" };

export const assetHeaders = Effect.fnUntraced(function* (file: string) {
	const path = yield* Path.Path;
	const document = [".htm", ".html"].includes(path.extname(file).toLowerCase());
	// A public file may be called icon-maskable-192.png, so only what the bundler wrote counts.
	const bundled = path.basename(path.dirname(file)) === "assets";
	const fingerprinted = bundled && /[.-](?:[a-f0-9]{8,}|(?=[A-Za-z0-9_-]*[A-Z0-9])[A-Za-z0-9_-]{8,})\.[^.]+$/u.test(path.basename(file));
	const assetCache = fingerprinted ? "public, max-age=31536000, immutable" : "no-cache";
	return document ? { ...documentHeaders, "cache-control": "no-store" } : { "cache-control": assetCache };
});

// A marketing page changes with each deploy, so a cache keeps it and asks again; a page for visitors also differs by session, so it stays private.
export function pageHeaders(visitors: boolean): Record<string, string> {
	return {
		...documentHeaders,
		...(visitors ? { "cache-control": "private, no-cache", vary: "Cookie" } : { "cache-control": "public, no-cache" }),
	};
}
