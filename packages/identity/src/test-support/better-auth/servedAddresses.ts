import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import type { BetterAuthPlugin } from "better-auth";
import { admin } from "better-auth/plugins";
import { ConfigProvider, Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const ORIGIN = "http://localhost";

interface Offer extends Pick<DeclaredOptions, "emailAndPassword" | "socialProviders"> {
	readonly plugins?: readonly BetterAuthPlugin[];
}

interface Address {
	readonly contentType: string;
	readonly method: string;
	readonly path: string;
}

// Better Auth hands out its own endpoints and those of the declared plugins, so an address that an update adds is asked too.
function addressesOf(api: object): readonly Address[] {
	return Object.values(api).flatMap(({ options, path }) =>
		path === undefined || options.metadata?.SERVER_ONLY === true
			? []
			: [{ contentType: options.metadata?.allowedMediaTypes?.[0] ?? "application/json", method: [options.method].flat()[0], path }],
	);
}

const startApp = Effect.fnUntraced(function* (offer: Offer) {
	const options = { ...offer, "baseURL": ORIGIN, logger: { disabled: true }, plugins: [admin(), ...(offer.plugins ?? [])] };
	yield* migrateBetterAuth({ options });
	yield* rateLimitWindows.apply;
	const mounted = yield* betterAuthMount({ options }).pipe(
		Effect.provide(
			ConfigProvider.layer(
				ConfigProvider.fromEnv({
					env: { "BETTER_AUTH_SECRET": "served-addresses-story-secret-with-32-characters" },
				}),
			),
		),
	);
	const app = HttpRouter.toWebHandler(
		Layer.merge(mounted.routes, hostRequestLimit).pipe(Layer.provide([NodeCrypto.layer, Layer.succeed(SessionPolicy, mounted.sessions)])),
		{ disableLogger: true },
	);
	yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));
	return { addresses: addressesOf(mounted.auth.api), handler: app.handler };
});

interface Engine {
	app?: Effect.Success<ReturnType<typeof startApp>>;
	offer: Offer;
}

export const servedAddresses = storyKit({
	after: {
		*declared(engine) {
			engine.app = yield* startApp(engine.offer);
		},
	},
	around: withIdentityDatabase,
	clock: storyClock,
	create: (): Engine => ({ offer: {} }),
	layer: postgres,
	name: "addresses an app serves",
	runIf: testDatabase,
	stages: ["declared"],
	verbs: ({ app }) => {
		if (app === undefined) {
			throw new Error("The app has not started");
		}
		const status = Effect.fn("ServedAddresses.status")(({ contentType, method, path }: Address) =>
			Effect.promise(async () => {
				const response = await app.handler(
					new Request(`${ORIGIN}/api/auth${path}`, {
						...(method === "GET" ? {} : { body: contentType === "application/json" ? "{}" : "" }),
						headers: { "content-type": contentType, origin: ORIGIN },
						method,
					}),
				);
				await response.text();
				return response.status;
			}),
		);
		return {
			served: Effect.fn("ServedAddresses.served")(function* () {
				const open = yield* Effect.filter(app.addresses, (address) =>
					Effect.map(status(address), (answer) => answer !== HttpStatus.fromLiteral("NotFound")),
				);
				return new Set(open.map(({ path }) => path));
			}),
		};
	},
});

export function declares(name: string, offer: Offer) {
	return servedAddresses.trait("declared", `the app declares ${name}`, (engine) => {
		engine.offer = offer;
	});
}
