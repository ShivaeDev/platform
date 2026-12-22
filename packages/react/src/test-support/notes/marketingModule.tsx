import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
import { About } from "#test/notes/About.tsx";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { Welcome } from "#test/notes/Welcome.tsx";

export const marketingModule = clientModule({}, () => ({
	routes: (root) => {
		const about = createRoute({
			component: About,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "About Notes" }, { content: "Who makes Notes", name: "description" }] }),
			path: "/about",
			staticData: { marketing: true },
		});
		const figures = createRoute({
			component: (): ReactElement => <h2>Notes per person</h2>,
			getParentRoute: () => about,
			path: "/figures",
			staticData: { permission: ReadEverything },
		});
		return [
			createRoute({ component: Welcome, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
			about.addChildren([figures]),
		];
	},
}));
