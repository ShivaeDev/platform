import { Schema } from "effect";
import { HttpClientError } from "effect/http";

// Webhook and interaction paths carry their token, and Effect's failure reason records the full request URL, so this error keeps the tokenless url and only the reason's kind and underlying cause.
export class DiscordTransportError extends Schema.TaggedError<DiscordTransportError>()("DiscordTransportError", {
	cause: Schema.optionalKey(HttpClientError.HttpClientErrorSchema),
	method: Schema.optionalKey(Schema.String),
	url: Schema.optionalKey(Schema.String),
}) {
	override get message() {
		const reason = this.cause?.kind ?? "No answer";
		return this.method === undefined || this.url === undefined ? reason : `${reason} (${this.method} ${this.url})`;
	}
}

export class DiscordGatewayClosed extends Schema.TaggedError<DiscordGatewayClosed>()("DiscordGatewayClosed", {
	code: Schema.Number,
}) {}

export class DiscordGatewayProtocolError extends Schema.TaggedError<DiscordGatewayProtocolError>()("DiscordGatewayProtocolError", {}) {}
