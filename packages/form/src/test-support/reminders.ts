import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { vi } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { form } from "#form.ts";
import { MomentFromInput, OptionalMomentFromInput } from "#momentFromInput.ts";

const Reminder = Schema.Struct({ remindAt: MomentFromInput, repeatUntil: OptionalMomentFromInput });

export const reminders = storyKit({
	*create() {
		vi.stubEnv("TZ", "Europe/Berlin");
		yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllEnvs()));
		return { registry: AtomRegistry.make() };
	},
	name: "reminder form in Berlin",
	stages: [],
	verbs: ({ registry }, { tell }) => {
		function opens(remindAt: string) {
			const row = { remindAt: new Date(remindAt), repeatUntil: null };
			return form(Reminder, { initialValues: Schema.encodeSync(Reminder)(row), onSubmit: Effect.succeed });
		}
		return {
			savesAgain: Effect.fn("Reminders.savesAgain")(function* (remindAt: string) {
				tell(`she opens the reminder of ${remindAt} and saves it as it is`);
				const reminder = opens(remindAt);
				registry.set(reminder.submit, undefined);
				const saved = yield* AtomRegistry.getResult(registry, reminder.submit, { suspendOnWaiting: true });
				return { saved: saved.remindAt.toISOString(), shown: reminder.values.value.remindAt, until: saved.repeatUntil };
			}),
		};
	},
});
