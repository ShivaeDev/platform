import { Effect } from "effect";
import { adminFindings } from "#imports/adminFindings.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule } from "#rule.ts";

export const adminPaths = defineRule({
	check: (inputs) => importGraph(inputs).pipe(Effect.map((graph) => adminFindings(graph, inputs.sources))),
	description:
		"Admin-only source files live under an admin/ segment; member code cannot reach admin/ implementations. Registration and module composition files (registration, module and modules) may import admin registrations, screens, pages and make files, and the file that builds the admin area with adminApp may import admin files such as its shell. Move the file to the folder named by the finding.",
	id: "imports/admin-paths",
	registrable: false,
});
