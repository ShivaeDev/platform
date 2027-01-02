import { Effect, type Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { anyFollower, type followedThrough } from "#test/moments/anyFollower.ts";
import { anyForm, type Opened } from "#test/moments/anyForm.ts";
import { anyLife, type World } from "#test/moments/anyLife.ts";
import { explored, propsOf } from "#test/moments/explored.ts";
import { lived, ordersOf } from "#test/moments/lived.ts";
import type { FormMessage } from "#ui/core/FormMessage.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { emptyState } from "#ui/state/form.ts";
import { formRules } from "#ui/state/formRules.ts";

const kit = storyKit({
	create: () => Effect.succeed({}),
	name: "form moments",
	stages: ["form"],
	verbs: (_, { tell }) => ({
		anyFollower: (holds: (world: ReturnType<typeof followedThrough>) => boolean) => {
			tell("values that follow others live through typing, reloads, saves and newer records");
			return anyFollower(holds);
		},
		anyForm: (holds: (form: Opened) => boolean) => {
			tell("forms of random schemas open, each with a random record");
			return anyForm(holds);
		},
		anyLife: (holds: (world: World) => boolean) => {
			tell("a form lives through random acts");
			return anyLife(holds);
		},
		// Every order of so many moments in which the form ends otherwise than she expects.
		badLives: (length: number) =>
			Effect.sync(() => {
				tell(`every order of ${length} moments happens to a form`);
				return ordersOf(length).flatMap((moves) => {
					const life = lived(moves);
					return life === undefined || JSON.stringify(life.ends) === JSON.stringify(life.expected) ? [] : [{ moves: moves.join(", "), ...life }];
				});
			}),
		happensInEveryOrder: (payload: Schema.Struct<Schema.Struct.Fields>, row: Values, messages: readonly FormMessage[]) =>
			Effect.sync(() => {
				tell(`${messages.length} things, a save and its answers happen in every order`);
				return explored(payload, row, messages);
			}),
		opens: (payload: Schema.Struct<Schema.Struct.Fields>, row: Values) =>
			Effect.sync(() => {
				tell("a form opens with a record");
				const rules = formRules({ name: "Form", payload });
				return { props: propsOf(rules.recordIn(row)), rules, state: emptyState(rules.starting()) };
			}),
	}),
});

export const moments = { it: kit.it };
