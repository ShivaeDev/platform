import { Effect } from "effect";
import { loadQuery } from "@shivaedev/react/adapters/loadQuery.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { Notices } from "#client/Notices.tsx";
import { DeleteControl } from "#modules/notes/test-support/DeleteControl.tsx";
import { connectedIn, type Screen } from "#modules/notes/test-support/screenState.ts";
import { acquireScreen, screenView } from "#test-support/screenState.ts";

export const deleteControls = Effect.fnUntraced(function* (engine: Screen) {
	const view = yield* acquireScreen(engine);
	const { notes: client } = yield* connectedIn(engine, view.registry);
	const notes = yield* Effect.promise(() => loadQuery(view.registry, client.list.query(), { abortController: new AbortController() }));
	yield* view.render(
		<Notices>
			{notes.map((note) => (
				<DeleteControl client={client} key={note.id} note={note} />
			))}
		</Notices>,
	);
});

export function deleteControlVerbs(engine: Screen, tell: (line: string) => void) {
	function control(title: string) {
		const section = [...screenView(engine).container.querySelectorAll("section")].find((element) => element.getAttribute("aria-label") === title);
		const button = section?.querySelector("button");
		if (section === undefined || button === undefined || button === null) {
			throw new Error(`Missing delete control for ${title}`);
		}
		return { button, section };
	}
	return {
		deleteNote: (title: string) =>
			Effect.promise(async () => {
				tell(`delete ${title}`);
				const { button } = control(title);
				if (button.disabled) {
					throw new Error(`Cannot delete ${title} while its control is disabled`);
				}
				await reactAct(async () => button.click());
			}),
		deleteState: (title: string) =>
			Effect.sync(() => {
				const { button, section } = control(title);
				return { button: `${button.textContent}, ${button.disabled ? "disabled" : "enabled"}`, completion: section.querySelector("p")?.textContent };
			}),
	};
}
