import { Schema } from "effect";

export const OrderError = Schema.Struct({
	error: Schema.String,
	order: Schema.optionalKey(Schema.Number),
	orderId: Schema.optionalKey(Schema.String.check(Schema.isUUID())),
	status: Schema.optionalKey(Schema.Number),
});
