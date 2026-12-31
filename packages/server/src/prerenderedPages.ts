import { Data, Effect, FileSystem, Option, Path, Schema } from "effect";
import { HttpBody, HttpServerResponse } from "effect/http";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";

const Manifest = Schema.fromJsonString(
	Schema.Struct({
		origin: Schema.String,
		pages: Schema.Array(
			Schema.Struct({
				file: Schema.String,
				kind: Schema.Literals(["app", "invitation", "marketing", "signedOut"]),
				path: Schema.String,
				scripts: Schema.optional(Schema.Array(Schema.String)),
			}),
		),
	}),
);

export class PrerenderedManifestInvalid extends Data.TaggedError("PrerenderedManifestInvalid")<{ readonly message: string }> {}

export const PRERENDERED = "/prerendered/";
export const EVERYWHERE = "*";
export const PICTURES = `${PRERENDERED}assets/`;

function addressesOf(path: string): RegExp {
	if (path === EVERYWHERE) {
		return /^/u;
	}
	const segments = path.split("/").map((segment) => (/^:|\$/u.test(segment) ? "[^/]+" : RegExp.escape(segment)));
	return new RegExp(`^${segments.join("/")}$`, "u");
}

function withScripts(html: string, scripts: readonly string[]): string {
	return html.replace(/<\/head>/iu, (end) => `${scripts.map((file) => `<link rel="modulepreload" crossorigin href="${file}">`).join("")}${end}`);
}

function openParts(path: string): number {
	return path === EVERYWHERE ? Number.POSITIVE_INFINITY : path.split(/:|\$/u).length;
}

// The build writes the marketing pages, the pages for visitors, the previews of invitations, the app's own page with its preview, the files for search engines and their manifest under prerendered/; a root without one serves index.html everywhere. The pages name the app's address, which the build does not know, so each is completed once here.
export const prerenderedPages = Effect.fn("Server.prerenderedPages")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(root, "prerendered");
	const manifest = path.join(folder, "manifest.json");
	const read = yield* fs.readFileString(manifest).pipe(
		Effect.map(Option.some),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<string>())),
		Effect.mapError((error) => new PrerenderedManifestInvalid({ message: `${manifest}: ${error.message}` })),
	);
	if (Option.isNone(read)) {
		return [];
	}
	const { origin: placeholder, pages } = yield* Schema.decodeUnknownEffect(Manifest)(read.value).pipe(
		Effect.mapError((error) => new PrerenderedManifestInvalid({ message: `${manifest} is not the manifest the build writes: ${error.message}` })),
	);
	const { origin } = yield* publicOrigin;
	return yield* Effect.forEach(
		pages.toSorted((left, right) => openParts(left.path) - openParts(right.path)),
		(page) =>
			Effect.gen(function* () {
				const file = path.join(folder, page.file);
				const written = yield* HttpServerResponse.file(file);
				const contentType = written.headers["content-type"] ?? "text/html";
				const type = contentType.startsWith("text/") ? `${contentType}; charset=utf-8` : contentType;
				const text = withScripts((yield* fs.readFileString(file)).replaceAll(placeholder, origin), page.scripts ?? []);
				return {
					addresses: addressesOf(page.path),
					kind: page.kind,
					path: page.path,
					response: HttpServerResponse.setBody(written, HttpBody.text(text, type)),
					text,
					type,
					visitors: page.kind === "invitation" || page.kind === "signedOut" || page.path === "/",
				};
			}),
	);
});

// The build renders a page such as a password reset without the code in its address, so a page with anything but the way back in its search is left to the app.
export function builtFor({ kind }: { readonly kind: string }, search: URLSearchParams): boolean {
	return kind !== "signedOut" || [...search.keys()].every((name) => name === "returnTo");
}
