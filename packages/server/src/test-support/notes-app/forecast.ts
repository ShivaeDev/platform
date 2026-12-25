import { Context, Effect, Layer, Option, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { type ApiClient, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { filterStatus } from "@shivaedev/http/filterStatus.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";

const Weather = Schema.Struct({ summary: Schema.String });

class WeatherService extends Context.Service<
	WeatherService,
	ApiClient<typeof Weather.Type> & { readonly native: HttpClient.HttpClient; readonly url: string }
>()("@shivaedev/server/test/notes-app/WeatherService") {}

// The operation says nothing about the weather service being away, as the contract's guide advises.
const Today = query("today", {
	*run() {
		const { read, url } = yield* WeatherService;
		return Option.match(yield* read(`${url}/today`), { onNone: () => "no forecast", onSome: ({ summary }) => summary });
	},
});

// An integration of its own reads the native answer.
const Radar = query("radar", {
	*run() {
		const { native, url } = yield* WeatherService;
		const { status } = yield* filterStatus(native).get(`${url}/today`).pipe(Effect.catchTag("HttpClientError", Effect.die));
		return `answered ${status}`;
	},
});

export const Forecast = defineModule({
	middleware: AuthenticatedUser,
	name: "forecast",
	operations: [Radar, Today],
	wire: { radar: { rejections: {}, success: Schema.String }, today: { rejections: {}, success: Schema.String } },
});

export function forecastModule(url: string) {
	const services = Layer.effect(
		WeatherService,
		Effect.gen(function* () {
			const client = yield* makeApiClient({ bodyLimit: 1024, schema: Weather, source: "weather" });
			return { ...client, native: yield* HttpClient.HttpClient, url };
		}),
	).pipe(Layer.provide(FetchHttpClient.layer));
	return { module: Forecast, services } satisfies AppModule;
}
