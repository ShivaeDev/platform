import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Page } from "#test/wide/Page.tsx";

const styles = fileURLToPath(import.meta.resolve("@shivaedev/react/tailwind.css"));

export const openPage = storyKit({
	create: () => render(<Page />),
	inspect: ({ container }) => container.innerHTML,
	name: "a page with a shape of its own at a computer",
	stages: [],
	verbs: ({ container }, story) => ({
		...screenDriver({ act: reactAct, pending: () => false, root: container, tell: story.tell }),
		classVariants: () => Effect.promise(() => readFile(styles, "utf8")),
	}),
});
