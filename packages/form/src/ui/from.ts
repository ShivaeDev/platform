import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import type { NeedsOfQuery } from "#ui/types/NeedsOfQuery.ts";
import type { Offers } from "#ui/types/textFields.ts";

// Choices that the server knows. The form reads them when it draws the field.
export class From<out T, out R = never> {
	declare readonly "~needs": R;
	declare readonly "~value": T;
	readonly pairs: (answer: unknown) => Offered;
	readonly query: ContractQuery<unknown, unknown, unknown> | undefined;
	constructor(query: ContractQuery<unknown, unknown, unknown> | undefined, pairs: (answer: unknown) => Offered) {
		this.query = query;
		this.pairs = pairs;
	}
}

type Missing = "" | 0 | false | null | undefined;

// The query may wait for another field, such as `each.muscle.value && api.exercises.of.query({ muscle: each.muscle.value })`.
export function from<A, TChecks, const T, TMissing extends Missing = never>(
	query: ContractQuery<A, unknown, TChecks> | TMissing,
	choices: (answer: A) => Offers<T>,
): From<T, NeedsOfQuery<TChecks>> {
	return new From(query || undefined, trusted<(answer: unknown) => Offered>(choices));
}
