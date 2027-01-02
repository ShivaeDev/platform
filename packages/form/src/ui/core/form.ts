import { Array, Effect, Equal, Stream } from "effect";
import { Subscription } from "effect/ui";
import { Html } from "effect/ui/html";
import { afterPress } from "#adapters/afterPress.ts";
import { FormEvents, FormMessage } from "#ui/core/FormMessage.ts";
import { findHalfTyped } from "#ui/core/findHalfTyped.ts";
import { formParts } from "#ui/core/formParts.ts";
import { moveFocus } from "#ui/core/moveFocus.ts";
import { formDrafts } from "#ui/drafts/form.ts";
import { type Saves, saveCommand } from "#ui/saving/saveCommand.ts";
import { saveOnce } from "#ui/saving/saveOnce.ts";
import { type LastSeen, savesWhatIsLeft } from "#ui/saving/savesWhatIsLeft.ts";
import { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, FormState } from "#ui/state/form.ts";
import { type FormCommand, formRules } from "#ui/state/formRules.ts";
import { receivedRow, restored, startedOver } from "#ui/state/receiving.ts";
import { asks, chose, refused, type Step, save, saved } from "#ui/state/saving.ts";
import { shownForm } from "#ui/state/shownForm.ts";
import { filled, left, typed } from "#ui/state/typing.ts";

export function formCore(command: FormCommand & Saves) {
	const rules = formRules(command);
	const drafts = formDrafts(rules.plan, rules.starting);
	const saves = saveOnce();
	const sends = saveCommand(command, saves, drafts);
	const seen = new Map<string, LastSeen>();

	// A form that saves by itself does so while somebody already writes in the next field.
	function commandsOf({ focus, save: asked }: Step, { drawn: { says, savesItself } }: FormProps) {
		return [...(focus === undefined || savesItself ? [] : [moveFocus.make({ to: focus })]), ...(asked === undefined ? [] : [sends(asked, says)])];
	}
	// Reading the page for a half typed date takes a command, so a form without dates saves at once.
	function submitted(state: FormState, props: FormProps) {
		if (rules.asksForDates) {
			return { commands: [findHalfTyped.make()], state };
		}
		const step = save(rules, state, props, props.drawn.savesItself);
		return { commands: commandsOf(step, props), state: step.state };
	}
	function changed(state: FormState, props: FormProps, done: boolean) {
		return done && props.drawn.savesItself ? submitted(state, props) : { commands: [], state };
	}

	const Form = Html.component({
		events: FormEvents,
		message: FormMessage,
		model: FormState,
		name: command.name,
		props: FormProps,
		restore: false,
	}).make({
		init: () => emptyState(rules.starting()),
		onPropsChange: (props, previous) => {
			if (props.turn !== previous.turn) {
				return FormMessage.Filled({ fills: props.fills.slice(previous.turn - props.turn) });
			}
			const before = rules.rowOf(previous);
			return Equal.equals(rules.rowOf(props), before) ? undefined : FormMessage.ReceivedRow({ before });
		},
		parts: (p, model) => {
			function parts() {
				const { drafts: typedNow, ...shown } = shownForm(rules, model, p.props);
				return { ...shown, draftAt: (path: string) => typedNow[path], ...formParts(p, typedNow, shown) };
			}
			return { ...parts(), again: parts };
		},
		subscriptions: ({ model, props }) => {
			const key = rules.draftKey(props);
			const kept = drafts.draftOf(model, props.drawn.files);
			seen.set(key, { model, props });
			const opens = Subscription.make("open", [key, model.opened, [...drafts.shown].join(" ")], ([draft]) =>
				Stream.unwrap(
					Effect.map(drafts.open(draft, rules.earlierDays(props)), (found) =>
						!model.opened || Object.keys(found.typed).some((path) => !(path in model.typed))
							? Stream.succeed(FormMessage.Restored(found))
							: Stream.empty,
					),
				),
			);
			const keeps = Subscription.make("keep", [key, JSON.stringify(kept)], ([draft]) => Stream.fromEffectDrain(drafts.keep(draft, kept)));
			const leaves = Subscription.make("leave", [key], ([draft]) =>
				Stream.unwrap(
					Effect.as(
						Effect.addFinalizer(() => {
							const last = seen.get(draft);
							seen.delete(draft);
							return last === undefined ? Effect.void : Effect.forkDetach(savesWhatIsLeft(rules, saves, sends, last), { startImmediately: true });
						}),
						Stream.never,
					),
				),
			);
			return model.opened ? [opens, leaves, keeps] : [opens, leaves];
		},
		update: {
			Changed: ($, change) => {
				const { commands, state } = changed(typed(rules, $.model, $.props, change), $.props, change.done);
				return $.set(state).run(...commands);
			},
			Checked: ($, { half }) => {
				const step = half === null ? save(rules, $.model, $.props, $.props.drawn.savesItself) : refused($.model, half.field, half.message);
				return $.set(step.state).run(...commandsOf(step, $.props));
			},
			Chose: ($, choice) => {
				const step = chose(rules, $.model, $.props, choice);
				const { commands, state } = changed(step.state, $.props, true);
				return $.set(state).run(...commandsOf(step, $.props), ...commands);
			},
			Filled: ($, { fills }) => {
				const { commands, state } = changed(filled(rules, $.model, $.props, fills), $.props, true);
				return $.set(state).run(...commands);
			},
			Finished: ($) => {
				const { commands, state } = changed($.model, $.props, true);
				return $.set(state).run(...commands);
			},
			Judged: ($, field) => left(rules, $.model, $.props, field),
			Left: ($, { id, path }) => $.run(afterPress.make({ id, path })),
			ReceivedRow: ($, { before }) => receivedRow(rules, $.model, $.props, before),
			Refused: ($, { field, message }) => {
				const step = refused($.model, field, message);
				return $.set(step.state).run(...commandsOf(step, $.props));
			},
			Restored: ($, draft) => {
				const next = restored(rules, $.model, $.props, draft);
				const running = saves.isRunning(rules.draftKey($.props), asks(rules, $.props, next.typed));
				if (!running || Object.keys(next.typed).length === 0) {
					return next;
				}
				const step = save(rules, next, $.props, false);
				return $.set(step.state).run(...commandsOf(step, $.props));
			},
			Saved: ($, { value }) => {
				const step = saved(rules, $.model, $.props, value);
				return $.set(step.state)
					.run(...commandsOf(step, $.props))
					.emit(FormEvents.Saved({ value }));
			},
			StartedOver: ($) => $.set(startedOver(rules, $.model)).run(moveFocus.make({ to: "first" })),
			Submitted: ($) => {
				const { commands, state } = submitted($.model, $.props);
				return $.set(state).run(...commands);
			},
			TurnedEye: ($, { path }) => $.evolve({ seen: (paths) => (paths.includes(path) ? Array.remove(paths, paths.indexOf(path)) : [...paths, path]) }),
		},
	});
	return { Form, rules, shown: drafts.shown };
}
