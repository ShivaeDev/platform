import type { Brand, Schema } from "effect";

type WithoutOverride<A> = A extends infer TValue & Brand.Brand<"Override"> ? TValue : A;

// The constructor input leaves out fields the variant generates, such as Model.DateTimeUpdateFromDate, and a caller may still pass one.
export type WriteInput<TVariant extends Schema.Top> = {
	readonly [TKey in keyof TVariant["~type.make.in"]]: WithoutOverride<TVariant["~type.make.in"][TKey]>;
};
