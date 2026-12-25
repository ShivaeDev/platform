import { Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { linkPreview } from "#linkPreview.ts";

const FORWARDING = ["cf-connecting-ip", "forwarded", "x-forwarded-for", "x-real-ip"];

// The app's own routes beside its calls: an export, and the API it had before, which is written for the Fetch API.
export function siteRoutes(ledger: string[], oldApi: HttpRouter.PathInput) {
	return Layer.mergeAll(
		HttpRouter.add(
			"*",
			"/export",
			Effect.map(HttpServerRequest.HttpServerRequest, ({ headers }) => {
				ledger.push("the export ran");
				return HttpServerResponse.text(`exported with ${headers.cookie ?? "no cookie"}`);
			}),
		),
		linkPreview(
			"/shared/:list",
			Effect.gen(function* () {
				const { list } = yield* HttpRouter.schemaPathParams(Schema.Struct({ list: Schema.Literals(["empty", "garden", "groceries", "lost"]) }));
				if (list === "lost") {
					return yield* Effect.die(new Error("The list is damaged"));
				}
				if (list === "empty") {
					return yield* new NotFound({ message: "No such list" });
				}
				if (list === "garden") {
					return { picture: "/photos/7", title: "Garden" };
				}
				return { description: 'Milk < "bread" & more', title: "Groceries" };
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
	);
}
