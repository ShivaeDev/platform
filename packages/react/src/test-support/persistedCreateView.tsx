import { Effect } from "effect";
import type { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { SessionBoundary } from "#client/sessionBoundary.ts";
import { CreateDraftProbe, DirectDraftProbe } from "#test/CreateDraftProbe.tsx";
import type { CreateEffect, CreateHeld } from "#test/createDraftFields.ts";

export const persistedCreateView = Effect.fnUntraced(function* (
	view: Rendered,
	persistence: Effect.Success<typeof draftPersistence>,
	create: CreateEffect = Effect.succeed,
	direct = false,
) {
	const held: CreateHeld = {};
	function node(session = "first") {
		return (
			<SessionBoundary connect={() => undefined} identify={(id) => id} recheck={() => undefined} session={session}>
				{() =>
					direct ? (
						<DirectDraftProbe create={create} held={held} persistence={persistence} />
					) : (
						<CreateDraftProbe create={create} held={held} persistence={persistence} />
					)
				}
			</SessionBoundary>
		);
	}
	const driver = screenDriver({ root: view.container, tell: () => undefined });
	yield* view.render(node());
	function form() {
		if (!held.form) {
			throw new Error("Expected a form");
		}
		return held.form;
	}
	return {
		...view,
		change: (value: string) =>
			reactAct(async () => {
				await Effect.runPromise(driver.enter('input[name="name"]', value));
			}),
		form,
		save: () =>
			reactAct(async () => {
				await Effect.runPromise(driver.submit());
			}),
		saving: () => held.created?.saving ?? false,
		show: (session: string) => view.render(node(session)),
	};
});
