import { Effect, Option, Schema } from "effect";

function remembered<A>(key: string, schema: Schema.Codec<A, string>) {
	const decode = Schema.decodeOption(schema);
	const encode = Schema.encodeSync(schema);
	return {
		read: Effect.sync(() => Option.getOrUndefined(decode(window.localStorage.getItem(`@shivaedev/native/${key}`) ?? ""))),
		write: (value: A) => Effect.sync(() => window.localStorage.setItem(`@shivaedev/native/${key}`, encode(value))),
	};
}

// The page that this phone rolled back last. The phone tells of it once, so the page remembers it: it must not be downloaded again, and
// the host may hear of it only days later.
export const rolledBackPage = remembered("rolled-back", Schema.fromJsonString(Schema.Struct({ reported: Schema.Boolean, version: Schema.String })));

// How often an update has begun to start while none of its starts worked.
export const unconfirmedStarts = remembered(
	"unconfirmed-starts",
	Schema.fromJsonString(Schema.Struct({ starts: Schema.Int, version: Schema.String })),
);
