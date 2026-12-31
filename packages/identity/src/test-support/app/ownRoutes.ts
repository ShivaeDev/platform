import { Effect, Layer, Option, Schema, Stream } from "effect";
import { HttpServerResponse } from "effect/http";
import { InternalServerError, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { SessionUser } from "#identity.ts";
import { httpRoute } from "#server/httpRoute.ts";
import { ReadNotes } from "#test/app/roles.ts";

const PAGE = "<script>document.cookie</script>";

const tornRow = Effect.as(Schema.decodeUnknownEffect(Schema.Number)("torn"), HttpServerResponse.text("row"));

const OUTAGE = Object.assign(new Error("the pool is empty"), { isRetryable: true });

function breaksAt<E>(row: Effect.Effect<string, E>) {
	const rows = Stream.concat(Stream.make("half"), Stream.fromEffect(Effect.andThen(Effect.logInfo("Reading row 2"), row)));
	return Effect.succeed(HttpServerResponse.stream(Stream.encodeText(rows), { headers: { "content-type": "text/csv" } }));
}

// The routes an app has beside its operations: a download, an upload, a page for anybody, and some that fail.
export function ownRoutes(shredded: string[]) {
	return Layer.mergeAll(
		httpRoute(
			"POST",
			"/notes/shred",
			ReadNotes,
			Effect.map(SessionUser, ({ name }) => {
				shredded.push(name);
				return HttpServerResponse.text(`shredded for ${name}`);
			}),
		),
		httpRoute(
			"GET",
			"/notes.csv",
			"signedIn",
			Effect.map(SessionUser, ({ name }) => HttpServerResponse.text(name, { contentType: "text/csv" })),
		),
		httpRoute(
			"POST",
			"/upload",
			"signedIn",
			Effect.gen(function* () {
				const { byteLength } = yield* readBoundedBody();
				const { name } = yield* SessionUser;
				return HttpServerResponse.text(`${byteLength} bytes from ${name}`);
			}),
		),
		httpRoute("GET", "/logo", "anybody", HttpServerResponse.text("logo", { headers: { "cache-control": "public, max-age=60" } })),
		httpRoute(
			"GET",
			"/everybody.csv",
			ReadNotes.any,
			Effect.map(SessionUser, ({ name }) => HttpServerResponse.text(name, { contentType: "text/csv" })),
		),
		httpRoute("GET", "/uploaded.svg", "anybody", HttpServerResponse.text("<svg/>", { contentType: "image/svg+xml" })),
		httpRoute("GET", "/uploaded.html", "anybody", HttpServerResponse.text(PAGE, { contentType: "text/html" })),
		httpRoute(
			"GET",
			"/report.html",
			"anybody",
			HttpServerResponse.text(PAGE, { contentType: "text/html", headers: { "content-security-policy": "default-src 'self'" } }),
		),
		httpRoute("GET", "/missing", "anybody", Effect.fail(new NotFound({ message: "No such note" }))),
		httpRoute("GET", "/shared/:token", "anybody", Effect.fail(new InternalServerError({ message: "disk 3 is full" }))),
		httpRoute("GET", "/outage", "signedIn", Effect.fail(OUTAGE)),
		httpRoute("GET", "/row", "anybody", tornRow),
		httpRoute("GET", "/own-row", "signedIn", tornRow),
		httpRoute("GET", "/export.csv", "signedIn", breaksAt(Effect.fromOption(Option.none<string>()))),
		httpRoute("GET", "/large.csv", "signedIn", breaksAt(Effect.fail(OUTAGE))),
	);
}
