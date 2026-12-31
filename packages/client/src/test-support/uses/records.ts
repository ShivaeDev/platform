import { Schema } from "effect";

export const Entry = Schema.Struct({ addedBy: Schema.String, id: Schema.String, inBasket: Schema.Boolean, name: Schema.String });
export const Item = Schema.Struct({ id: Schema.String, title: Schema.String });
export const Answer = Schema.Literals(["yes", "maybe", "no"]);
export const Bottle = Schema.Struct({ capacityMl: Schema.Int, id: Schema.String, name: Schema.String, openedAt: Schema.NullOr(Schema.String) });
export type Item = typeof Item.Type;
export type Entry = typeof Entry.Type;
export type Bottle = typeof Bottle.Type;
export const Sound = Schema.Literals(["off", "quiet", "loud"]);
export type Sound = typeof Sound.Type;
export const Version = Schema.Struct({ by: Schema.String, text: Schema.String, version: Schema.Int });
export type Version = typeof Version.Type;
export const WeighInPlan = Schema.Struct({ at: Schema.NullOr(Schema.String), weekdays: Schema.Array(Schema.Int) });
export const LoggedSet = Schema.Struct({ id: Schema.String, reps: Schema.Int });
export type WeighInPlan = typeof WeighInPlan.Type;
export type LoggedSet = typeof LoggedSet.Type;

export interface Day {
	readonly id: string;
	readonly name: string;
}

export interface PhotoSet {
	readonly day: string;
	readonly id: string;
}
