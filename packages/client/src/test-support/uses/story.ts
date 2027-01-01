import { type Duration, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Person } from "#test/shelf/people.ts";
import { adaVerbs } from "#test/uses/adaVerbs.ts";
import { appVerbs } from "#test/uses/appVerbs.ts";
import { host } from "#test/uses/host/host.ts";
import { openUses } from "#test/uses/open.ts";
import { sleeps } from "#test/uses/sleeps.ts";

export const uses = storyKit({
	create: () => openUses,
	inspect: ({ page }) => ({ address: page.href?.(), shown: page.container?.textContent }),
	name: "real screens",
	stages: ["page"],
	verbs: (engine, story) => {
		const ada = adaVerbs(engine, story.tell);
		return {
			ada: { ...ada, opens: (path: string) => Effect.andThen(engine.opens(path), ada.looks()) },
			theApp: appVerbs,
			theDevice: {
				holds: (person: Person | null) => Effect.andThen(Effect.ignore(engine.holds(person)), ada.settles()),
				leaves: (person: Person | null) => Effect.andThen(Effect.ignore(engine.holds(person)), ada.looks()),
				loadsPage: engine.loadsPage,
				shows: () => Effect.sync(() => document.body.textContent),
				sleeps: (time: Duration.Input) => Effect.andThen(sleeps(time), ada.looks()),
			},
			theServer: {
				...host.verbs,
				changes: (does: () => void) => Effect.andThen(host.verbs.changes(does), ada.settles()),
				letsGo: (name: string) => Effect.andThen(host.verbs.letsGo(name), ada.settles()),
				tells: (does: () => void) => Effect.andThen(host.verbs.changes(does), ada.looks()),
			},
		};
	},
});

export function opens(path: string) {
	return uses.trait("page", `Ada has ${path} open`, (engine) =>
		Effect.andThen(
			engine.opens(path),
			Effect.suspend(() => adaVerbs(engine, () => undefined).settles()),
		),
	);
}
