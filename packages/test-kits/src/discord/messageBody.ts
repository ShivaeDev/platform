import { Option, Schema } from "effect";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { Embeds, embedsTooLong } from "#discord/embeds.ts";
import { discordError, invalidForm } from "#discord/replies.ts";

const Fields = Schema.Record(Schema.String, Schema.Unknown);
const Component = Schema.StructWithRest(Schema.Struct({ type: Schema.Number }), [Fields]);
const AllowedMentions = Schema.Struct({
	parse: Schema.optionalKey(Schema.Array(Schema.Literals(["everyone", "roles", "users"]))),
	repliedUser: Schema.optionalKey(Schema.Boolean),
	roles: Schema.optionalKey(Schema.Array(Schema.String)),
	users: Schema.optionalKey(Schema.Array(Schema.String)),
}).pipe(Schema.encodeKeys({ repliedUser: "replied_user" }));
const Reference = Schema.Struct({
	channelId: Schema.optionalKey(Schema.String),
	failIfNotExists: Schema.optionalKey(Schema.Boolean),
	guildId: Schema.optionalKey(Schema.String),
	messageId: Schema.String,
}).pipe(Schema.encodeKeys({ channelId: "channel_id", failIfNotExists: "fail_if_not_exists", guildId: "guild_id", messageId: "message_id" }));
const Body = Schema.fromJsonString(
	Schema.Struct({
		allowedMentions: Schema.optionalKey(AllowedMentions),
		components: Schema.optionalKey(Schema.Array(Component)),
		content: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(2000))),
		embeds: Schema.optionalKey(Embeds),
		flags: Schema.optionalKey(Schema.Number),
		messageReference: Schema.optionalKey(Reference),
	}).pipe(Schema.encodeKeys({ allowedMentions: "allowed_mentions", messageReference: "message_reference" })),
);

export const EPHEMERAL = 64;
export const LOADING = 128;

// An edit ends the loading state, and it cannot change whether a reply is private.
export function editedFlags(current: number, asked: number | undefined) {
	return ((asked ?? current) & ~(LOADING | EPHEMERAL)) | (current & EPHEMERAL);
}

export type MessageFields = typeof Body.Type;

function conflicting(mentions: typeof AllowedMentions.Type | undefined) {
	return (["roles", "users"] as const).some((kind) => mentions?.parse?.includes(kind) === true && (mentions[kind]?.length ?? 0) > 0);
}

export function messageFields(raw: string, creating: boolean): MessageFields | FakeHttpReply {
	const decoded = Schema.decodeUnknownOption(Body)(raw);
	if (Option.isNone(decoded) || conflicting(decoded.value.allowedMentions) || embedsTooLong(decoded.value.embeds ?? [])) {
		return invalidForm();
	}
	const fields = decoded.value;
	const empty = (fields.content ?? "") === "" && (fields.embeds ?? []).length === 0 && (fields.components ?? []).length === 0;
	return creating && empty ? discordError(400, 50_006, "Cannot send an empty message") : fields;
}

export function isReply(value: MessageFields | FakeHttpReply): value is FakeHttpReply {
	return "status" in value;
}
