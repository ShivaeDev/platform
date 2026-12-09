import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { querySignals } from "@shivaedev/contract/querySignals.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import type { Screen } from "#test/Screen.ts";
import { Editor } from "#test/settings-example/Editor.tsx";
import { makeClient } from "#test/settings-example/makeClient.ts";

export function openScreen(screen: Screen, url: string, token: string, entityId: number, tell: (line: string) => void) {
	const client = makeClient(url, token, entityId);
	return screen.open(<Editor client={client} />).pipe(
		Effect.map((root) => {
			const signals = querySignals(client.query);
			return {
				...root,
				client,
				driver: screenDriver({
					act: async (action) => {
						await reactAct(action);
					},
					pending: () =>
						root.registry.get(client.status).connection !== "live"
						|| root.registry.get(client.query).waiting
						|| root.container.querySelector("button")?.disabled !== false,
					root: root.container,
					tell,
				}),
				entityId,
				nextResult: () => {
					const before = root.registry.get(signals).completed;
					return until(AtomRegistry.toStream(root.registry, signals), ({ completed }) => completed > before, { name: "pushed settings" });
				},
			};
		}),
	);
}
