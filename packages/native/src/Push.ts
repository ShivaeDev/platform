import { Schema } from "effect";
import { keysOf } from "#keysOf.ts";

// A phone writes these as they are, and a control character would end the generated Java and Swift text that holds them.
function line(expected: string) {
	return Schema.String.check(Schema.isPattern(/^[^\s\p{Cc}](?:[^\n\r\p{Cc}]*[^\s\p{Cc}])?$/u, { expected }));
}

const NAME = /^[a-z][\w-]*$/iu;

const Button = Schema.Struct({
	id: Schema.String.check(Schema.isPattern(NAME, { expected: "the id of a button, such as log: letters, digits, - and _, first a letter" })),
	opens: Schema.optionalKey(Schema.Literal(true)),
	reply: Schema.optionalKey(line("the words in the empty field that the button shows: one line without a space at either end")),
	title: line("the text on a button: one line without a space at either end"),
});

const Wav = Schema.String.check(
	Schema.isPattern(/^[^/\\].*\.wav$/u, { expected: "the path of a WAV file from the application's folder, such as native/chime.wav" }),
);

const SOUND = /^[a-z][\d_a-z]*$/u;

const MOST_BUTTONS = 3;

// Android draws three buttons and leaves out the others without a word.
const Buttons = Schema.Array(Button).check(
	Schema.makeFilter((buttons) => {
		if (buttons.length === 0 || buttons.length > MOST_BUTTONS) {
			return `Expected one to ${MOST_BUTTONS} buttons, because Android draws no more`;
		}
		const both = buttons.findIndex(({ opens, reply }) => opens === true && reply !== undefined);
		if (both !== -1) {
			return { issue: "Expected a button that either opens the app or takes a reply", path: [both, "reply"] };
		}
		const again = buttons.findIndex(({ id }, index) => buttons.findIndex((each) => each.id === id) < index);
		return again === -1 || { issue: "Expected an id that no other button of the set has", path: [again, "id"] };
	}),
);

export const Push = Schema.Struct({
	actions: Schema.optionalKey(
		keysOf(Buttons, (name) =>
			NAME.test(name) ? undefined : "Expected the name of a set of buttons, such as usual: letters, digits, - and _, first a letter",
		),
	),
	channel: line("the name of the notification channel that Android shows in its settings: one line without a space at either end"),
	sounds: Schema.optionalKey(
		keysOf(Wav, (name) =>
			SOUND.test(name)
				? undefined
				: "Expected the name of a sound, such as chime: small letters, digits and _, first a letter, because Android takes no other",
		),
	),
});

export type Push = typeof Push.Type;

export type PushButton = typeof Button.Type;

export const PUSH_ENTITLEMENTS = ["aps-environment", "com.apple.developer.usernotifications.time-sensitive", "keychain-access-groups"] as const;
