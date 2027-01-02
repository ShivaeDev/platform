import type { LookOf, SoundOf } from "#PushPhone.ts";
import type { AnswerSchema } from "#server/answering.ts";

// What the app did not declare is a sentence, which the error about a message that uses it then quotes.
type Declared<T, TMissing extends string> = [T] extends [never] ? TMissing : T;
export type AnswerOf<TAnswers extends AnswerSchema> = Declared<
	TAnswers["Type"],
	"Name what the buttons answer: definePush({ answers: Schema.TaggedUnion({ … }) })"
>;
export type Look<TPhone> = Declared<LookOf<TPhone>, "Declare looks in the app's parts.push and name the app: definePush({ phone: nativeApp })">;
export type Sound<TPhone> = Declared<SoundOf<TPhone>, "Declare sounds in the app's parts.push and name the app: definePush({ phone: nativeApp })">;

type Alerting<TSound> =
	| {
			readonly sound?: TSound;
			readonly urgency?: "urgent";
	  }
	| { readonly sound?: never; readonly urgency: "quiet" };

export type NewsKind<TSound> = Alerting<TSound> & {
	readonly detail?: string;
	readonly label: string;
	readonly startsOff?: true;
};
