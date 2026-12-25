import { Context, Effect, Layer, Option, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { type ApiClient, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";

const Weather = Schema.Struct({ summary: Schema.String });

class WeatherService extends Context.Service<WeatherService, ApiClient<typeof Weather.Type> & { readonly url: string }>()(
	"@shivaedev/server/test/notes-app/WeatherService",
) {}

// The operation says nothing about the weather service being away, as the contract's guide advises.
const Today = query("today", {
	*run() {
		const { read, url } = yield* WeatherService;
		return Option.match(yield* read(`${url}/today`), { onNone: () => "no forecast", onSome: ({ summary }) => summary });
	},
});

export const Forecast = defineModule({
	middleware: AuthenticatedUser,
	name: "forecast",
	operations: [Today],
	wire: { today: { rejections: {}, success: Schema.String } },
});

export function forecastModule(url: string) {
	const services = Layer.effect(
		WeatherService,
		Effect.map(makeApiClient({ bodyLimit: 1024, schema: Weather, source: "weather" }), (client) => ({ ...client, url })),
	).pipe(Layer.provide(FetchHttpClient.layer));
	return { module: Forecast, services } satisfies AppModule;
}
