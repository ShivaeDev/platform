import { Effect, Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { CommandSignal } from "@shivaedev/contract/commandSignal.ts";
import { rememberRequest } from "@shivaedev/contract/queryRequest.ts";
import type { Forbidden, NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Readers } from "#test/uses/host/Readers.ts";
import { connectionLost } from "#test/uses/host/refusals.ts";
import { SELF } from "#test/uses/host/self.ts";
import { Traffic } from "#test/uses/host/Traffic.ts";

interface Subject {
	readonly subject?: string;
}
type Usual = Forbidden | NotFound | RpcClientError | ServiceUnavailable;
interface Own<E> {
	readonly fails?: E;
}
// A bound operation has one, and `forSubject` knows it by that.
const runtime = {};

// Stands in for the host of an app. A query is live: it reads again after each command and after `changes`.
export function makeServer() {
	const traffic = new Traffic();
	const readers = new Readers();
	function query<I, A, E = never>(name: string, answer: (input: I, person: string) => A, _own?: Own<E>) {
		const atoms = Atom.family(({ input, subject }: { readonly input: I; readonly subject: string | undefined }) => {
			const read = traffic.reaches(name, input, () => answer(input, subject ?? SELF), subject);
			const asked: Atom.Atom<AsyncResult.AsyncResult<A, E | Usual>> = Atom.make((get) => {
				get.addFinalizer(readers.opens(() => get.refreshSelf()));
				return trusted<Effect.Effect<A, E | Usual>>(readers.counts(read));
			});
			rememberRequest(asked, { name, payload: input, subject });
			return asked;
		});
		return {
			name,
			query: (...[input, options]: undefined extends I ? [input?: I, options?: Subject] : [input: I, options?: Subject]) =>
				atoms({ input: trusted<I>(input), subject: options?.subject }),
			run: (input: I) => trusted<Effect.Effect<A, E | Usual>>(traffic.reaches(name, input, () => answer(input, SELF))),
			runtime,
		};
	}
	function command<F extends Schema.Struct.Fields, A, E = never>(
		name: string,
		fields: F,
		answer: (input: Schema.Struct.Type<F>, person: string) => A,
		_own?: Own<E>,
	) {
		const run = Effect.fnUntraced(function* (input: Schema.Struct.Type<F>, { subject }: Subject = {}) {
			const signal = yield* CommandSignal;
			signal("sent");
			const value = yield* traffic.reaches(name, input, () => answer(input, subject ?? SELF), subject);
			readers.tell();
			if (traffic.loses(name)) {
				return yield* Effect.fail(connectionLost);
			}
			yield* traffic.answers(name);
			signal("accepted");
			const reflected = Effect.tap(readers.haveRead, () => Effect.sync(() => signal("reflected")));
			yield* Effect.forkDetach(reflected, { startImmediately: true });
			return value;
		});
		return { name, payload: Schema.Struct(fields), run: trusted<(...input: Parameters<typeof run>) => Effect.Effect<A, E | Usual>>(run), runtime };
	}
	return {
		clear: () => {
			traffic.clear();
			readers.clear();
		},
		command,
		query,
		verbs: { ...traffic.verbs, changes: (does: () => void) => Effect.andThen(Effect.sync(does), Effect.sync(readers.tell)) },
	};
}
