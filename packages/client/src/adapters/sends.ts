import { type Cause, Effect } from "effect";

interface Answers<A, E, M1, M2> {
	readonly onFailure: (cause: Cause.Cause<E>) => M2;
	readonly onSuccess: (value: A) => M1;
}

// The body of a component's Command that sends a contract's command and answers with the component's own messages.
export function sends<TInput, A, E, R, M1, M2>(command: { readonly run: (input: TInput) => Effect.Effect<A, E, R> }, answers: Answers<A, E, M1, M2>) {
	return Effect.map(
		Effect.context<R>(),
		(services) => (input: TInput) => command.run(input).pipe(Effect.matchCause(answers), Effect.provideContext(services)),
	);
}
