import { Effect, Stream } from "effect";
import { Subscription } from "effect/ui";
import { FormMessage } from "#ui/core/FormMessage.ts";
import { saveKeys } from "#ui/core/saveKeys.ts";
import type { FormDrafts } from "#ui/drafts/form.ts";
import type { saveCommand } from "#ui/saving/saveCommand.ts";
import type { saveOnce } from "#ui/saving/saveOnce.ts";
import { type LastSeen, savesWhatIsLeft } from "#ui/saving/savesWhatIsLeft.ts";
import type { FormRules } from "#ui/state/formRules.ts";

interface Tools {
	readonly drafts: FormDrafts;
	readonly rules: FormRules;
	readonly saves: ReturnType<typeof saveOnce>;
	readonly sends: ReturnType<typeof saveCommand>;
}

// Opens what the device kept, keeps what is typed, and saves what is left when the form goes.
export function formSubscriptions({ drafts, rules, saves, sends }: Tools) {
	const seen = new Map<string, LastSeen>();
	return ({ model, props }: LastSeen) => {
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
		if (props.readOnly) {
			return [opens];
		}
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
		return model.opened ? [opens, leaves, keeps, saveKeys(key)] : [opens, leaves];
	};
}
