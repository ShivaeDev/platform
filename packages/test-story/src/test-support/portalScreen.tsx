import { useAtomValue } from "@effect/atom-react";
import { Deferred, Effect, Fiber } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { createPortal } from "react-dom";
import { render } from "#client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { pageState } from "#server/pageState.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";

export const portalScreen = storyKit({
	clock: "test",
	*create() {
		const view = yield* render(null);
		const response = yield* Deferred.make<string>();
		const sampled = yield* Deferred.make<void>();
		const pending = Atom.make(false);
		const contents = Atom.make("Ready");
		const load = yield* Deferred.make<void>();
		yield* Effect.gen(function* () {
			yield* Deferred.await(load);
			const next = yield* Deferred.await(response);
			view.registry.set(contents, next);
			view.registry.set(pending, false);
		}).pipe(Effect.forkScoped);
		function Sheet() {
			const text = useAtomValue(contents);
			const busy = useAtomValue(pending);
			return createPortal(
				<section aria-busy={busy} aria-label="News sheet" role="dialog">
					<p>{text}</p>
				</section>,
				document.body,
			);
		}
		function Notices() {
			const [notice, setNotice] = useState("Deleted the news");
			return createPortal(
				<div aria-live="polite">
					<p>{notice}</p>
					<button onClick={() => setNotice("The news is back")} type="button">
						Undo
					</button>
				</div>,
				document.body,
			);
		}
		yield* view.render(
			<main>
				<button
					onClick={() => {
						view.registry.set(pending, true);
						Deferred.doneUnsafe(load, Effect.void);
					}}
					type="button"
				>
					Load news
				</button>
				<Sheet />
				<Notices />
			</main>,
		);
		return { pending, response, sampled, view };
	},
	inspect: ({ view }) => view.container.ownerDocument.body.innerHTML,
	name: "portal screen settling",
	stages: [],
	verbs: ({ pending, response, sampled, view }, story) => {
		let waiting = false;
		const screen = screenDriver({
			act: async (action) => {
				await reactAct(async () => {
					const completed = action();
					if (waiting) {
						Deferred.doneUnsafe(sampled, Effect.void);
					}
					await completed;
				});
			},
			pending: () => {
				const busy = view.registry.get(pending);
				waiting = busy;
				return busy;
			},
			root: view.container,
			tell: story.tell,
		});
		return {
			...screen,
			deliver: (text: string) => Deferred.succeed(response, text),
			startSettling: () =>
				Effect.gen(function* () {
					const settling = yield* screen.settle().pipe(Effect.forkScoped({ startImmediately: true }));
					yield* Deferred.await(sampled);
					return Fiber.join(settling);
				}),
			stateInFailures: () => pageState(view.container),
		};
	},
});
