import { Schema } from "effect";
import { Color, Png } from "#artFile.ts";
import { keysOf } from "#keysOf.ts";

// A phone writes these as they are, and a control character would end the generated Java and Swift text that holds them.
function line(expected: string) {
	return Schema.String.check(Schema.isPattern(/^[^\s\p{Cc}](?:[^\n\r\p{Cc}]*[^\s\p{Cc}])?$/u, { expected }));
}

const Wav = Schema.String.check(
	Schema.isPattern(/^[^/\\].*\.wav$/u, { expected: "the path of a WAV file from the application's folder, such as native/chime.wav" }),
);

const SOUND = /^[a-z][\d_a-z]*$/u;

// Both phones read a picture by the name of its file, which Android writes in small letters, and two underscores part a look from its picture.
const DRAWN = /^[a-z][\da-z]*(?:_[\da-z]+)*$/u;

function drawn(what: string) {
	return (name: string) =>
		DRAWN.test(name) ? undefined : `Expected the name of ${what}: small letters, digits and single _ between them, first a letter`;
}

const Look = Schema.Struct({
	color: Color,
	icon: Png,
	pictures: keysOf(Png, drawn("a picture, such as calm")).check(
		Schema.makeFilter((pictures) => Object.keys(pictures).length > 0 || "Expected at least one picture, which a message with this look shows"),
	),
});

export const Push = Schema.Struct({
	channel: line("the name of the notification channel that Android shows in its settings: one line without a space at either end"),
	looks: Schema.optionalKey(keysOf(Look, drawn("a look, such as evening"))),
	sounds: Schema.optionalKey(
		keysOf(Wav, (name) =>
			SOUND.test(name)
				? undefined
				: "Expected the name of a sound, such as chime: small letters, digits and _, first a letter, because Android takes no other",
		),
	),
});

export type Push = typeof Push.Type;

export const PUSH_ENTITLEMENTS = ["aps-environment", "com.apple.developer.usernotifications.time-sensitive", "keychain-access-groups"] as const;
