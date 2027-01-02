import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { type Config, ConfigProvider, Context, Effect, Layer, Ref } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";
import { collectRepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { columnKeyTestLayer } from "@shivaedev/test-kits/sql/columnKeyTestLayer.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { calendarCallback } from "#server/calendarCallback.ts";
import { calendarFile, type FiledEvent } from "#server/calendarFile.ts";
import { calendarLayer } from "#server/calendarLayer.ts";
import { calendarLinks } from "#server/calendarLinks.ts";
import type { GoogleCalendar } from "#server/GoogleCalendar.ts";

export interface CalendarApp {
	readonly environment: Readonly<Record<string, string>>;
	readonly google: Layer.Layer<GoogleCalendar, Config.ConfigError>;
	readonly logs: LogRecorder;
	// What the link in a mail about somebody's sessions answers with.
	readonly sessions: Ref.Ref<readonly FiledEvent[]>;
	readonly sql: Context.Context<SqlClient.SqlClient | Reactivity.Reactivity>;
}

export const calendarApp = Effect.fnUntraced(function* ({ environment, google, logs, sessions, sql }: CalendarApp) {
	const server = yield* Layer.build(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }));
	const { address } = Context.get(server, HttpServer.HttpServer);
	const origin = HttpServer.formatAddress(address);
	const services = yield* Layer.build(
		calendarLayer.pipe(
			Layer.provide(google),
			Layer.provideMerge(collectRepositoryModels),
			Layer.provide(columnKeyTestLayer),
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ ...environment, "PUBLIC_URL": origin }))),
			Layer.provideMerge(logs.layer),
			Layer.provideMerge(Layer.succeedContext(sql)),
		),
	);
	const mailed = httpRoute("GET", "/api/sessions", "anybody", Effect.flatMap(Ref.get(sessions), calendarFile));
	yield* Layer.build(HttpRouter.serve(Layer.mergeAll(calendarCallback, calendarLinks, mailed), { disableListenLog: true, disableLogger: true })).pipe(
		Effect.provideContext(Context.merge(server, services)),
	);
	return { browser: yield* httpVisitor(origin), origin, services };
});
