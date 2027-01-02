import { findHalfTyped } from "#ui/core/findHalfTyped.ts";
import { moveFocus } from "#ui/core/moveFocus.ts";
import type { saveCommand } from "#ui/saving/saveCommand.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { type Step, save } from "#ui/state/saving.ts";

// What a change, a save or its answer makes the form do next.
export function formSteps(rules: FormRules, sends: ReturnType<typeof saveCommand>) {
	function commandsOf({ focus, save: asked }: Step, { drawn: { says, savesItself } }: FormProps) {
		return [...(focus === undefined || savesItself ? [] : [moveFocus.make({ to: focus })]), ...(asked === undefined ? [] : [sends(asked, says)])];
	}
	function submitted(state: FormState, props: FormProps) {
		if (rules.asksForDates) {
			return { commands: [findHalfTyped.make()], state };
		}
		const step = save(rules, state, props, props.drawn.savesItself);
		return { commands: commandsOf(step, props), state: step.state };
	}
	// A form that saves by itself says nothing yet about the new row that somebody is still in.
	function changed(state: FormState, props: FormProps, done: boolean, path?: string) {
		const fresh = state.fresh.filter((row) => path === undefined || isInside(path, row));
		return done && props.drawn.savesItself ? submitted({ ...state, fresh }, props) : { commands: [], state };
	}
	return { changed, commandsOf, submitted };
}
