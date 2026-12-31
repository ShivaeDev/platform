import { Effect, Option, Schema } from "effect";

// A value that the page keeps on this phone.
export function remembered<A>(key: string, schema: Schema.Codec<A, string>) {
	const name = `@shivaedev/native/${key}`;
	const decode = Schema.decodeOption(schema);
	const encode = Schema.encodeSync(schema);
	function readNow() {
		return Option.getOrUndefined(decode(window.localStorage.getItem(name) ?? ""));
	}
	const read = Effect.sync(readNow);
	return {
		read,
		readNow,
		take: Effect.tap(
			read,
			Effect.sync(() => window.localStorage.removeItem(name)),
		),
		write: (value: A) => Effect.sync(() => window.localStorage.setItem(name, encode(value))),
		writeNow: (value: A) => window.localStorage.setItem(name, encode(value)),
	};
}
