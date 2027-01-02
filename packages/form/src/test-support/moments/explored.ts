import { Cause, Effect, Equal, Schema } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";
import { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { afterPress } from "#adapters/afterPress.ts";
import { FormMessage } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { moveFocus } from "#ui/core/moveFocus.ts";
import { moveIntoRows } from "#ui/core/moveIntoRows.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { nothingDrawn } from "#ui/state/Drawn.ts";
import type { FormState } from "#ui/state/form.ts";

export function propsOf(row: Values) {
	const drawn = { ...nothingDrawn(), names: new Map(Object.keys(row).map((name) => [name, name])) };
	return { drawn, fills: [], key: "", readOnly: false, row, startAt: null, turn: 0 };
}

// Tries every order of these messages, together with a save and its answers. `closed` says that it has seen them all: no order lost what she
// typed, ran two saves at once, sent what the schema refuses or refused without saying why.
export function explored(payload: Schema.Struct<Schema.Struct.Fields>, row: Values, messages: readonly FormMessage[]) {
	const { Form, rules } = formCore({ name: "Form", payload, run: Effect.succeed });
	const props = propsOf(row);
	// Of a case that she left and comes back to during its save, what the record held is gone.
	const fields = new Set(Object.keys(row).filter((name) => valuesIn(row[name]) === undefined || Array.isArray(row[name])));
	function shown(model: FormState) {
		const { valueAt } = Story.parts(Form, { model, props });
		return rules.plan.filter(([name]) => fields.has(name)).map(([name, plan]) => valueAt(name, plan));
	}
	const fits = Schema.is(Schema.toType(payload));
	return Story.explore(Form, props, {
		commands: [
			[SendCommand, { error: [Cause.fail("offline")], success: ({ input }) => [valuesIn(input)?.input] }],
			[afterPress, { success: ({ id, path }) => [FormMessage.Judged({ id, path })] }],
			[moveFocus, { success: [Component.noop] }],
			[moveIntoRows, { success: [Component.noop] }],
		],
		depth: 40,
		invariant: ({ model, pending }) => {
			const saves = pending.filter(({ command }) => command.name === "SendCommand").length;
			return saves <= 1 && (model.sent !== null) === (saves === 1);
		},
		messages: [...messages, FormMessage.Submitted()],
		transition: ({ after, before, message }) => {
			if (message._tag === "Submitted") {
				return after.sent !== null || Story.parts(Form, { model: after, props }).wrong.length > 0;
			}
			if (message._tag === "Saved") {
				const sent = before.sent?.typed ?? {};
				const later = Object.keys(before.typed).filter((path) => before.typed[path] !== sent[path]);
				return fits(message.value) && Equal.equals(shown(after), shown(before)) && later.every((path) => after.typed[path] === before.typed[path]);
			}
			return true;
		},
	});
}
