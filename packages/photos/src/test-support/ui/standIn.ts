import { Effect, Schema } from "effect";
import { arrivesFirst } from "@shivaedev/contract/arrivesFirst.ts";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

const sent: { readonly command: string; readonly input: unknown }[] = [];
const refused = new Set<string>();
const isId = Schema.is(Schema.String.check(Schema.isUUID()));

// A command of an app that this package has no server for. It only remembers what it got.
export function standIn<const F extends Schema.Struct.Fields>(name: string, fields: F) {
	return {
		name,
		payload: Schema.Struct(fields),
		run: (input: Schema.Struct.Type<F>) =>
			Effect.andThen(
				arrivesFirst(input),
				Effect.suspend(() => {
					sent.push({ command: name, input });
					return refused.delete(name) ? Effect.fail(new ServiceUnavailable({ message: "It did not answer." })) : Effect.void;
				}),
			),
	};
}

export function failsOnce(name: string) {
	refused.add(name);
}

function told(input: unknown): unknown {
	const words: unknown = JSON.parse(JSON.stringify(input, (_, value: unknown) => (isId(value) ? "a photo" : value)));
	return words;
}

export function sentByUses() {
	return sent.splice(0).map(({ command, input }) => [command, told(input)]);
}
