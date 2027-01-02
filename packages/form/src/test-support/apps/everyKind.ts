import { Schema } from "effect";
import { Day, Days } from "@shivaedev/identity/day.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { ClientId, ExerciseId } from "#test/apps/studio.ts";

// What `PhotoId` of photos says to the form.
interface PhotoId extends Schema.String {
	readonly "~@shivaedev/form/kind"?: "PhotoId by photoPicker";
	readonly Rebuild: PhotoId;
}
const PhotoId: PhotoId = Schema.String.annotate({ "~@shivaedev/form/kind": "PhotoId by photoPicker" });

const Password = Schema.Redacted(Schema.String);
const Say = Schema.Struct({ kind: Schema.Literal("say"), words: Schema.String });
const Pay = Schema.Struct({ clientId: ClientId, kind: Schema.Literal("pay") });
const Enter = Schema.Struct({ kind: Schema.Literal("enter"), password: Password });

// A field of every kind that a command may hold, so that the type and the page can be asked about each.
export const KINDS = {
	accessToken: Schema.String,
	account: Schema.Union([Say, Enter]),
	amounts: Schema.Array(Schema.Int),
	anything: Schema.Any,
	bills: Schema.Array(Schema.Union([Say, Pay])),
	birthday: Day,
	buddies: Schema.Array(ClientId),
	clientId: ClientId,
	colours: Schema.Array(Schema.Literals(["red", "blue"])),
	cover: PhotoId,
	deleted: Schema.Boolean,
	either: Schema.Union([Schema.Literal("auto"), Schema.Number]),
	exerciseId: ExerciseId,
	guests: Schema.Array(Schema.Struct({ clientId: ClientId, name: Schema.String })),
	holiday: Days,
	kilos: Schema.Number,
	logins: Schema.Array(Schema.Struct({ password: Password, user: Schema.String })),
	nickname: Schema.String.pipe(Schema.brand("Nickname")),
	orderIds: Schema.Array(Schema.String),
	password: Password,
	pictures: Schema.Array(PhotoId),
	place: Schema.Struct({ street: Schema.String }),
	reward: Schema.TaggedUnion({ Coins: { amount: Schema.Int }, Hug: {} }),
	season: Schema.Literals(["summer", "winter"]),
	settings: Schema.Record(Schema.String, Schema.String),
	startsAt: Schema.DateTimeUtc,
	tasks: Schema.NonEmptyArray(Schema.Struct({ title: Schema.String })),
	ticks: Schema.Array(Schema.Boolean),
	version: Schema.Int,
	wakesAt: Schema.Date,
	wantsMail: Schema.Boolean,
};

type Each<TKind extends "nullable" | "optional"> = {
	[Name in keyof typeof KINDS]: TKind extends "nullable" ? Schema.NullOr<(typeof KINDS)[Name]> : Schema.optionalKey<(typeof KINDS)[Name]>;
};
function each(wrap: (kind: Schema.Top) => Schema.Top): unknown {
	return Object.fromEntries(Object.entries(KINDS).map(([name, kind]) => [name, wrap(kind)]));
}
export const NULLABLE = trusted<Each<"nullable">>(each(Schema.NullOr));
export const OPTIONAL = trusted<Each<"optional">>(each(Schema.optionalKey));
