import { Schema } from "effect";
import { HttpClientError } from "effect/http";

export class DiscordTransportError extends Schema.TaggedError<DiscordTransportError>()("DiscordTransportError", {
	cause: Schema.optionalKey(HttpClientError.HttpClientErrorSchema),
}) {}

export class DiscordGatewayClosed extends Schema.TaggedError<DiscordGatewayClosed>()("DiscordGatewayClosed", {
	code: Schema.Number,
}) {}

export class DiscordGatewayProtocolError extends Schema.TaggedError<DiscordGatewayProtocolError>()("DiscordGatewayProtocolError", {}) {}
