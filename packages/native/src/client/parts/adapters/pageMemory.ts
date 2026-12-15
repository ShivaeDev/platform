import { Effect, Option, Schema } from "effect";

export function remembered<A>(key: string, schema: Schema.Codec<A, string>) {
	const name = `@shivaedev/native/${key}`;
	const decode = Schema.decodeOption(schema);
	const encode = Schema.encodeSync(schema);
	const read = Effect.sync(() => Option.getOrUndefined(decode(window.localStorage.getItem(name) ?? "")));
	return {
		read,
		take: Effect.tap(
			read,
			Effect.sync(() => window.localStorage.removeItem(name)),
		),
		write: (value: A) => Effect.sync(() => window.localStorage.setItem(name, encode(value))),
		writeNow: (value: A) => window.localStorage.setItem(name, encode(value)),
	};
}

// The page that this phone rolled back last. The phone tells of it once, so the page remembers it: it must not be downloaded again, and
// the host may hear of it only days later.
export const rolledBackPage = remembered(
	"rolled-back",
	Schema.fromJsonString(Schema.Struct({ archive: Schema.String, reported: Schema.Boolean, version: Schema.String })),
);

// The update that the host offered last and the phone holds, by the checksum of its archive, since a script can give a held page any
// label; and how often an update began to start while none of its starts worked.
export const offeredPage = remembered("offered", Schema.fromJsonString(Schema.Struct({ archive: Schema.String, version: Schema.String })));
export const unconfirmedStarts = remembered(
	"unconfirmed-starts",
	Schema.fromJsonString(Schema.Struct({ starts: Schema.Int, version: Schema.String })),
);
