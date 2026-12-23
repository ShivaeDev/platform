import { Effect } from "effect";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { App } from "#test/bare-notices/App.tsx";

export const bareApp = storyKit({
	create: () => render(<App />),
	name: "an app that owns its registry",
	stages: ["screen"],
	verbs: ({ container, unmount }) => ({
		leaves: () => unmount,
		text: () => Effect.sync(() => container.ownerDocument.body.textContent),
	}),
});

export const saved = bareApp.trait("screen", "a person has saved and reads so", ({ container }) =>
	Effect.promise(() => reactAct(async () => container.querySelector("button")?.click())),
);
