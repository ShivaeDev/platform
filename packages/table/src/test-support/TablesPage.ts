import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { NotesPage } from "#test/NotesPage.ts";
import { RunsPage } from "#test/RunsPage.ts";

export const TablesPage = Html.component({ message: Schema.Never, model: Schema.Null, name: "TablesPage" }).make({
	init: () => null,
	update: () => null,
	view: (h) => h.main(NotesPage(h, {}), RunsPage(h, {})),
});
