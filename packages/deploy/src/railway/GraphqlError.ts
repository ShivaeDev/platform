import { Schema } from "effect";

export class RailwayGraphqlError extends Schema.TaggedError<RailwayGraphqlError>()("RailwayGraphqlError", {
	message: Schema.String,
}) {}
