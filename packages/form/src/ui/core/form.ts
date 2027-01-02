import { Array, Equal } from "effect";
import { Html } from "effect/ui/html";
import { afterPress } from "#adapters/afterPress.ts";
import { FormEvents, FormMessage } from "#ui/core/FormMessage.ts";
import { formParts } from "#ui/core/formParts.ts";
import { formSteps } from "#ui/core/formSteps.ts";
import { formSubscriptions } from "#ui/core/formSubscriptions.ts";
import { moveFocus } from "#ui/core/moveFocus.ts";
import { moveIntoRows } from "#ui/core/moveIntoRows.ts";
import { startAt } from "#ui/core/startAt.ts";
import { formDrafts } from "#ui/drafts/form.ts";
import { type Saves, saveCommand } from "#ui/saving/saveCommand.ts";
import { saveOnce } from "#ui/saving/saveOnce.ts";
import { goneLast } from "#ui/schema/goneRows.ts";
import { keyOf } from "#ui/schema/rows.ts";
import { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, FormState, onlyShown } from "#ui/state/form.ts";
import { type FormCommand, formRules } from "#ui/state/formRules.ts";
import { receivedRow, restored, startedOver } from "#ui/state/receiving.ts";
import { addedRow, removedRow, rowBack } from "#ui/state/rowEdits.ts";
import { asks, refused, save, saved } from "#ui/state/saving.ts";
import { shownForm } from "#ui/state/shownForm.ts";
import { typed } from "#ui/state/typed.ts";
import { filled, left } from "#ui/state/typing.ts";

export function formCore(command: FormCommand & Saves) {
	const rules = formRules(command);
	const drafts = formDrafts(rules.plan, rules.starting);
	const saves = saveOnce();
	const sends = saveCommand(command, saves, drafts);
	const { changed, commandsOf, submitted } = formSteps(rules, sends);

	function pointsAt(state: FormState, props: FormProps, opens = false) {
		const shown = props.readOnly ? onlyShown(state) : state;
		return props.startAt === null || props.startAt === "" ? [] : [startAt.make({ opens, path: rules.pathOf(shown, props, props.startAt) })];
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
			const points = props.startAt !== previous.startAt;
			const before = rules.rowOf(previous.readOnly ? props : previous);
			const isOther = props.readOnly !== previous.readOnly || !Equal.equals(rules.rowOf(props), before);
			// While the form only shows, the page may pass through other versions of the record, which say nothing about what somebody typed before.
			if (isOther && !(props.readOnly && previous.readOnly)) {
				return FormMessage.ReceivedRow({ before, points });
			}
			return points ? FormMessage.Pointed() : undefined;
		},
		parts: (p, model) => {
			function parts(state = p.props.readOnly ? onlyShown(model) : model) {
				const { drafts: typedNow, ...shown } = shownForm(rules, state, p.props);
				return { ...shown, draftAt: (path: string) => typedNow[path], ...formParts(p, typedNow, shown) };
			}
			return { ...parts(), again: () => parts(), atFirst: () => parts({ ...model, typed: {} }) };
		},
		subscriptions: formSubscriptions({ drafts, rules, saves, sends }),
		update: {
			Added: ($, { path }) => {
				const next = addedRow(rules, $.model, $.props, path);
				return $.set(next).run(moveIntoRows.make({ path, row: next.fresh.at(-1) ?? null }));
			},
			Changed: ($, change) => {
				const { commands, state } = changed(typed(rules, $.model, $.props, change), $.props, change.done, change.path);
				return $.set(state).run(...commands);
			},
			Checked: ($, { half }) => {
				const step = half === null ? save(rules, $.model, $.props, $.props.drawn.savesItself) : refused($.model, half.field, half.message);
				return $.set(step.state).run(...commandsOf(step, $.props));
			},
			Filled: ($, { fills }) => {
				if ($.props.readOnly) {
					return $.model;
				}
				const step = filled(rules, $.model, $.props, fills);
				const { commands, state } = changed(step.state, $.props, true, fills.find((fill) => "path" in fill)?.path);
				return $.set(state).run(...commandsOf(step, $.props), ...commands);
			},
			Finished: ($, { path }) => {
				const { commands, state } = changed($.model, $.props, true, path);
				return $.set(state).run(...commands);
			},
			Ignored: ($) => $.model,
			Judged: ($, field) => left(rules, $.model, $.props, field),
			Left: ($, { id, path }) => $.run(afterPress.make({ id, path })),
			Pointed: ($) => $.run(...pointsAt($.model, $.props)),
			PutBack: ($, { path }) => {
				const back = goneLast(rules.reading($.model, $.props).drafts[path]);
				const { commands, state } = changed(rowBack(rules, $.model, $.props, path), $.props, true);
				return $.set(state).run(moveIntoRows.make({ path, row: back === undefined ? null : `${path}.${keyOf(back.row)}` }), ...commands);
			},
			ReceivedRow: ($, { before, points }) => {
				const next = receivedRow(rules, $.model, $.props, before);
				return $.set(next).run(...(points ? pointsAt(next, $.props) : []));
			},
			Refused: ($, { field, message }) => {
				const step = refused($.model, rules.keyedAsSent($.model, $.props, field), message);
				return $.set(step.state).run(...commandsOf(step, $.props));
			},
			Removed: ($, { key, path }) => {
				const { commands, state } = changed(removedRow(rules, $.model, $.props, { key, path }), $.props, true);
				return $.set(state).run(moveIntoRows.make({ path, row: null }), ...commands);
			},
			Restored: ($, draft) => {
				const next = restored(rules, $.model, $.props, draft);
				const running = saves.isRunning(rules.draftKey($.props), asks(rules, $.props, next.typed));
				const points = $.model.opened ? [] : pointsAt(next, $.props, true);
				if (!running || Object.keys(next.typed).length === 0) {
					return $.set(next).run(...points);
				}
				const step = save(rules, next, $.props, false);
				return $.set(step.state).run(...commandsOf(step, $.props), ...points);
			},
			Saved: ($, { value }) => {
				const step = saved(rules, $.model, $.props, value);
				return $.set(step.state)
					.run(...commandsOf(step, $.props))
					.emit(FormEvents.Saved({ value }));
			},
			StartedOver: ($) => $.set(startedOver(rules, $.model)).run(moveFocus.make({ to: "first" })),
			Submitted: ($) => {
				const { commands, state } = submitted({ ...$.model, fresh: [] }, $.props);
				return $.set(state).run(...commands);
			},
			TurnedEye: ($, { path }) => $.evolve({ seen: (paths) => (paths.includes(path) ? Array.remove(paths, paths.indexOf(path)) : [...paths, path]) }),
		},
	});
	return { Form, rules, shown: drafts.shown };
}
