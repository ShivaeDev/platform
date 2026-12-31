import type { Effect } from "effect";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import type { SendServices } from "#ui/Sending.ts";

// A contract's command, or a function of your own that returns an Effect.
// Only a query has a `query`. It has a `run` as well, and sent like a command its answer would go nowhere.
export type Sendable<TInput, A, E, TChecks = never, TQuery = unknown, R = SendServices> =
	| ((input: TInput) => Effect.Effect<A, E, R>)
	| (CheckedCommand<TChecks> & {
			readonly name: string;
			readonly query?: TQuery;
			readonly run: (input: TInput) => Effect.Effect<A, E, R>;
			readonly subject?: string;
	  });

export type AnySendable<TInput> = Sendable<TInput, unknown, unknown, unknown>;

const names = new WeakMap<object, string>();
let named = 0;

// A function has no name that is its own, so it is known by itself. The same command for another person is another one, or what fails for one
// client of a coach would look saved once it works for the next.
export function idOf(command: { readonly name: string; readonly subject?: string | undefined }): string {
	const { name, subject } = command;
	if (typeof command !== "function") {
		return subject === undefined ? name : `${name} for ${subject}`;
	}
	const known = names.get(command);
	if (known !== undefined) {
		return known;
	}
	named += 1;
	const id = `${name} ${named}`;
	names.set(command, id);
	return id;
}

export function runOf<TInput, A, E>(command: Sendable<TInput, A, E, unknown>): (input: TInput) => Effect.Effect<A, E, SendServices> {
	return typeof command === "function" ? command : (input) => command.run(input);
}
