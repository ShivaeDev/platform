import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { admin } from "better-auth/plugins";
import { ConfigProvider, Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const ORIGIN = "http://localhost";

interface Offer extends Pick<BetterAuthOptions, "emailAndPassword" | "socialProviders"> {
	readonly plugins?: readonly BetterAuthPlugin[];
}

interface Address {
	readonly method: string;
	readonly path: string;
}

// Better Auth hands out its own endpoints and those of the declared plugins, so an address that an update adds is asked too.
function addressesOf(api: object): readonly Address[] {
	return Object.values(api).flatMap(({ options, path }) =>
		path === undefined || options.metadata?.SERVER_ONLY === true ? [] : [{ method: [options.method].flat()[0], path }],
	);
}

const startApp = Effect.fnUntraced(function* (offer: Offer) {
	const options = { ...offer, "baseURL": ORIGIN, logger: { disabled: true }, plugins: [admin(), ...(offer.plugins ?? [])] };
	yield* migrateBetterAuth({ options });
	const mounted = yield* betterAuthMount({ options }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(
			ConfigProvider.layer(
				ConfigProvider.fromEnv({
					env: { "AUTH_RATE_LIMIT_ENABLED": "false", "BETTER_AUTH_SECRET": "served-addresses-story-secret-with-32-characters" },
				}),
			),
		),
	);
	const app = HttpRouter.toWebHandler(Layer.merge(mounted.routes, hostRequestLimit), { disableLogger: true });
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
	verbs: ({ app }, story) => {
		if (app === undefined) {
			throw new Error("The app has not started");
		}
		return {
			addresses: () => app.addresses,
			visit: ({ method, path }: Address) =>
				Effect.promise(async () => {
					story.tell(`a visitor sends ${method} ${path}`);
					const response = await app.handler(
						new Request(`${ORIGIN}/api/auth${path}`, {
							...(method === "GET" ? {} : { body: "{}" }),
							headers: { "content-type": "application/json", origin: ORIGIN },
							method,
						}),
					);
					await response.text();
					return response.status;
				}),
		};
	},
});

export function declares(name: string, offer: Offer) {
	return servedAddresses.trait("declared", `the app declares ${name}`, (engine) => {
		engine.offer = offer;
	});
}
