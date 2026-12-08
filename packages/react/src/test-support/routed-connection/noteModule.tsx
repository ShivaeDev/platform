import { createRoute } from "@tanstack/react-router";
import { clientModule } from "#client/module.ts";
import { Notes } from "#test/connection/feature.ts";
import { NoteScreen } from "#test/routed-connection/noteScreens.tsx";

export const noteModule = clientModule({ notes: Notes }, (clients) => ({
	routes: (root) => [createRoute({ component: () => <NoteScreen {...clients} />, getParentRoute: () => root, path: "/note" })],
}));
