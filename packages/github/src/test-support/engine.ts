import { Context, Effect, Layer } from "effect";
import { GitHub } from "#github/service.ts";
import { answered } from "#test/answered.ts";
import { APP_VARIABLES, app, appClient, type Caller, INSTALLED_VARIABLES, reaching } from "#test/callers.ts";
import type { Client } from "#test/calls.ts";
import { fakeGitHub } from "#test/fakeGitHub.ts";
import { recorded } from "#test/secrets.ts";

export const createEngine = Effect.fnUntraced(function* (prefix: string) {
	const fake = yield* fakeGitHub(prefix);
	const recording = yield* recorded;
	const scope = yield* Effect.scope;
	const setup: { appClientBeside: boolean; caller: Caller } = { appClientBeside: false, caller: appClient(INSTALLED_VARIABLES) };
	const url = `${fake.server.url}${prefix}${prefix === "" ? "" : "/"}`;
	// Built on the first call, after the traits have said who calls.
	const client = yield* Effect.cached(
		Effect.suspend(() => Effect.map(Layer.buildWithScope(setup.caller(url), scope), (context) => Context.get(context, GitHub))),
	);
	const installations = yield* Effect.cached(
		Effect.suspend(() => {
			const layer = app(APP_VARIABLES)(url);
			const graph = setup.appClientBeside ? Layer.merge(layer, GitHub.layer.pipe(Layer.provide(layer), Layer.provide(reaching(url)))) : layer;
			// A server starts its work while its own Layer is built, so its calls carry what that build has already memoized.
			const server = Layer.effectContext(Effect.context<Layer.Success<typeof layer>>()).pipe(Layer.provide(graph));
			return Layer.buildWithScope(server, scope);
		}),
	);
	return { ...fake, client, installations, recording, setup, url };
});

export type Engine = Effect.Success<ReturnType<typeof createEngine>>;

export function acting({ client, recording }: Engine, tell: (line: string) => void) {
	function attempt<A, E, R>(line: string, effect: Effect.Effect<A, E, R>) {
		return Effect.suspend(() => {
			tell(line);
			return answered(effect.pipe(Effect.withSpan("application request"), Effect.provide(recording.layer)), recording.failures);
		});
	}
	return {
		attempt,
		withClient: <A, E, R>(line: string, use: (client: Client) => Effect.Effect<A, E, R>) => attempt(line, Effect.flatMap(client, use)),
	};
}

export type Acting = ReturnType<typeof acting>;
