import { expect } from "vitest";
import { openRoutes } from "#rules/stories/openRoutes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const ROUTES = `import { Effect, Layer } from "effect";
import { AgUiServer } from "effect/ai";
import { HttpRouter, HttpServerResponse, HttpStaticServer } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";

const orders = Effect.succeed(HttpServerResponse.text("orders"));

export const routes = Layer.mergeAll(
	HttpRouter.add("GET", "/api/orders.csv", orders), // reported: Adds a route without saying who may call it
	HttpRouter.use((router) => router.add("GET", "/api/invoices.csv", orders)), // reported
	HttpRouter.addAll([HttpRouter.route("GET", "/api/bills.csv", orders)]), // reported
	HttpStaticServer.layer({ root: "exports" }), // reported
	HttpApiBuilder.layer(Bills), // reported
	AgUiServer.layerHttp({ agent, path: "/api/help" }), // reported
	Layer.effectDiscard(Effect.flatMap(HttpRouter.HttpRouter, (router) => router.add("GET", "/api/taxes.csv", orders))), // reported
	httpRoute("GET", "/api/customers.csv", "signedIn", orders),
	HttpRouter.middleware((effect) => effect, { global: true }),
);
`;

const UNMARKED = ROUTES.replaceAll(/ \/\/ reported.*/gu, "");
const SHOP = {
	"package.json": '{ "name": "shop", "private": true, "type": "module", "dependencies": { "@shivaedev/platform": "0.120.0" } }',
	"src/routes.spec.ts": UNMARKED,
	"src/routes.ts": ROUTES,
	"tools/host/package.json": '{ "name": "host" }',
	"tools/host/src/routes.ts": UNMARKED,
};

ruleStory.it(
	"boundaries/open-routes reports a route of an application that says nowhere who may call it, and leaves tests and other packages alone",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(openRoutes);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
