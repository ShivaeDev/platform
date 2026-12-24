import { Data, Effect, FileSystem, Option, Path, Schema } from "effect";
import { HttpBody, HttpServerRequest, HttpServerResponse } from "effect/http";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

const Manifest = Schema.fromJsonString(
	Schema.Struct({
		origin: Schema.String,
		pages: Schema.Array(Schema.Struct({ file: Schema.String, kind: Schema.Literals(["invitation", "marketing", "signedOut"]), path: Schema.String })),
	}),
);

export class PrerenderedManifestInvalid extends Data.TaggedError("PrerenderedManifestInvalid")<{ readonly message: string }> {}

export const PRERENDERED = "/prerendered/";
export const PICTURES = `${PRERENDERED}assets/`;

function addressesOf(path: string): RegExp {
	const segments = path.split("/").map((segment) => (segment.includes("$") ? "[^/]+" : RegExp.escape(segment)));
	return new RegExp(`^${segments.join("/")}$`, "u");
}

// The build writes the marketing pages, the pages for visitors, the previews of invitations, the files for search engines and their manifest under prerendered/; a root without one serves the app shell everywhere. The pages name the app's address, which the build does not know, so each is completed once here.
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
	return yield* Effect.forEach(pages, (page) =>
		Effect.gen(function* () {
			const file = path.join(folder, page.file);
			const written = yield* HttpServerResponse.file(file);
			const type = written.headers["content-type"] ?? "text/html";
			const text = (yield* fs.readFileString(file)).replaceAll(placeholder, origin);
			return {
				addresses: addressesOf(page.path),
				kind: page.kind,
				response: HttpServerResponse.setBody(written, HttpBody.text(text, type.startsWith("text/") ? `${type}; charset=utf-8` : type)),
				visitors: page.kind !== "marketing" || page.path === "/",
			};
		}),
	);
});

// The build renders a page such as a password reset without the code in its address, so a page with anything but the way back in its search is left to the app.
export function builtFor({ kind }: { readonly kind: "invitation" | "marketing" | "signedOut" }, search: URLSearchParams): boolean {
	return kind !== "signedOut" || [...search.keys()].every((name) => name === "returnTo");
}

// `/`, a page like sign-up and an invitation are the built page to a visitor without a session and the app to one with a session. A visitor without cookies has none.
// The app is safe for anyone since it checks again in the browser, so nobody is taken for signed out when the lookup fails.
export const askedByVisitor = Effect.fn("Server.askedByVisitor")(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	if (request.headers.cookie === undefined || request.headers.cookie === "") {
		return true;
	}
	const policy = yield* Effect.serviceOption(SessionPolicy);
	if (Option.isNone(policy)) {
		return true;
	}
	return yield* policy.value.provider.get(request.headers).pipe(
		Effect.map(Option.isNone),
		Effect.catchTag("AuthUnavailable", () => Effect.succeed(false)),
	);
});
