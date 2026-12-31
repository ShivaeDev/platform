// What platform would own: a session's connection, live queries as shared Atoms, and a schema's words on a form.
import { Context, Effect, Layer, Option, Schema, SchemaParser } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { UiAtom, type Validation } from "effect/ui";
import { createAuthClient } from "better-auth/client";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { liveBindings } from "@shivaedev/contract/composeBindings.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { type Contracts, makeClient } from "@shivaedev/contract/makeClient.ts";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { formatIssue } from "@shivaedev/form/formatIssue.ts";

export interface ConnectOptions extends ClientOptions {
	readonly onConnect?: (registry: AtomRegistry.AtomRegistry) => void;
}

export function connect<const TContracts extends Contracts>(contracts: TContracts, { onConnect, ...options }: ConnectOptions = {}) {
	const made = makeClient(contracts, options);
	// One registry and one socket per signed-in person. They close when the component that provides them unmounts.
	const session = (userId: string) =>
		Layer.effectContext(
			Effect.gen(function* () {
				const registry = yield* Effect.acquireRelease(
					Effect.sync(() => AtomRegistry.make({ "defaultIdleTTL": 400 })),
					(open) => Effect.sync(() => open.dispose()),
				);
				for (const binding of liveBindings(made.api)) {
					const { connection, identity } = binding[LiveConnection];
					if (identity !== undefined) {
						registry.set(identity, userId);
					}
					registry.mount(connection);
				}
				registry.mount(made.runtime);
				onConnect?.(registry);
				const services = yield* AtomRegistry.getResult(registry, made.runtime);
				return services.pipe(
					Context.add(Reactivity.Reactivity, Context.getUnsafe(services, Reactivity.Reactivity)),
					Context.add(AtomRegistry.AtomRegistry, registry),
				);
			}).pipe(Effect.orDie),
		);
	return { api: made.api, made, session };
}

export function live<const TName extends string, TInput, A>(name: TName, query: { readonly query: (input: TInput) => Atom.Atom<A> }) {
	return UiAtom.family((input: TInput) => query.query(input), { name });
}

export function makeAuth(fetch?: typeof globalThis.fetch) {
	const client = createAuthClient({
		"baseURL": window.location.origin,
		fetchOptions: fetch === undefined ? {} : { customFetchImpl: fetch },
	});
	return { ...accountClient(client), session: authSession((signal) => client.getSession({ fetchOptions: { signal } })) };
}

export type Auth = ReturnType<typeof makeAuth>;

export function rulesOf<TSchema extends Schema.Codec<unknown, string>>(
	schema: TSchema,
): { readonly required: string; readonly rules: readonly Validation.Rule<string>[] } {
	const decode = SchemaParser.decodeUnknownResult(schema);
	function wrong(value: string) {
		const result = decode(value);
		return result._tag === "Failure" ? (formatIssue(result.failure).issues[0]?.message ?? "") : undefined;
	}
	return { required: wrong("") ?? "", rules: [[(value) => wrong(value) === undefined, (value) => wrong(value) ?? ""]] };
}

export function sends<TInput, A, E, R, B, C>(
	command: { readonly run: (input: TInput) => Effect.Effect<A, E, R> },
	answers: { readonly onFailure: (error: E) => B; readonly onSuccess: (value: A) => C },
) {
	return Effect.map(
		Effect.context<R>(),
		(services) => (input: TInput) => command.run(input).pipe(Effect.match(answers), Effect.provideContext(services)),
	);
}

export const refused = (message: string) =>
	({ _tag: "RequestedAdd", toast: { id: message, priority: "high", title: message, type: "error" } }) as const;

export const settled = (message: string) => ({ _tag: "RequestedClose", id: message }) as const;

export function wordsOf(error: unknown): string {
	const own = Option.getOrUndefined(Schema.decodeUnknownOption(Schema.Struct({ message: Schema.String }))(error));
	return failureKind(error) === "request" && own !== undefined ? own.message : "Something went wrong. Try again.";
}
