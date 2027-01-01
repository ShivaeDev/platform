import { Effect, Exit, Fiber } from "effect";
import type { saveCommand } from "#ui/saving/saveCommand.ts";
import type { SaveOnce } from "#ui/saving/saveOnce.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { save, saved } from "#ui/state/saving.ts";

export interface LastSeen {
	readonly model: FormState;
	readonly props: FormProps;
}

// Somebody took a coach's access away and left before the server had heard that they gave it. What a form that saves by itself has not sent
// when they leave goes out after the save that still runs, and the interrupted command tells in the corner when it fails.
export const savesWhatIsLeft = Effect.fnUntraced(function* (
	rules: FormRules,
	{ answerOf }: SaveOnce,
	sends: ReturnType<typeof saveCommand>,
	{ model, props }: LastSeen,
) {
	// A pick of last week that she only finds here again is not sent because she looked at it.
	// A half typed date looks like none, and what the server has refused it refuses again.
	if (typeof model.refused?.field === "string" || !(model.savesNext || (props.drawn.savesItself && !model.before))) {
		return;
	}
	const answer = model.sent === null ? undefined : yield* Effect.exit(answerOf(rules.draftKey(props)));
	if (answer !== undefined && Exit.isFailure(answer)) {
		return;
	}
	const step = answer === undefined ? save(rules, model, props, true) : saved(rules, { ...model, savesNext: true }, props, answer.value);
	if (step.save !== undefined) {
		yield* Fiber.interrupt(yield* Effect.forkChild(sends(step.save, props.drawn.says).effect, { startImmediately: true }));
	}
});
