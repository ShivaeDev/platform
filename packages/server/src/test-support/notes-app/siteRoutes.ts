import { Deferred, Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";

const FORWARDING = ["cf-connecting-ip", "forwarded", "x-forwarded-for", "x-real-ip"];

export interface Upload {
	readonly abandoned: Deferred.Deferred<void>;
	readonly started: Deferred.Deferred<void>;
}

// The app's own routes beside its calls: an export, and the API it had before, which is written for the Fetch API.
export function siteRoutes(ledger: string[], upload: Upload, oldApi: HttpRouter.PathInput) {
	return Layer.mergeAll(
		HttpRouter.add(
			"*",
			"/export",
			Effect.map(HttpServerRequest.HttpServerRequest, ({ headers }) => {
				ledger.push("the export ran");
				return HttpServerResponse.text(`exported with ${headers.cookie ?? "no cookie"}`);
			}),
		),
		HttpRouter.add("GET", "/.well-known/assetlinks.json", HttpServerResponse.text("the statements of the Android app")),
		HttpRouter.add(
			"*",
			oldApi,
			fetchRoute((request, client) =>
				Effect.promise(async () => {
					const text = await request.text();
					ledger.push(`the old API got ${text}`);
					const forwarded = FORWARDING.filter((name) => request.headers.has(name)).join(", ");
					return new Response(`${text} from ${client.address}, forwarded by ${forwarded === "" ? "nobody" : forwarded}`, {
						headers: { "access-control-allow-origin": "*" },
					});
				}),
			),
		),
		HttpRouter.add(
			"POST",
			"/upload",
			fetchRoute((request) => {
				request.signal.addEventListener("abort", () => Effect.runSync(Deferred.succeed(upload.abandoned, undefined)));
				return Effect.andThen(Deferred.succeed(upload.started, undefined), Effect.never);
			}),
		),
	);
}
