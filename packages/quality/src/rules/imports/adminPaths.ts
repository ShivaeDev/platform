import { Effect } from "effect";
import { adminFindings } from "#imports/adminFindings.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule } from "#rule.ts";

export const adminPaths = defineRule({
	check: (inputs) => Effect.flatMap(importGraph(inputs), (graph) => adminFindings(graph, inputs.sources)),
	description:
		"Admin-only source files live under an admin/ segment; member code cannot reach admin/ implementations. Registration and module composition files (registration, module and modules) may import admin registrations, screens, pages, make files and modules, such as the admin area's module that adminApp builds, and a registration may name the modules of its feature's admin/ folder. Member code that links into the admin area reads the permitted pages with useAdminNavigation() from @shivaedev/admin/client/adminApp.ts. Move the file to the folder named by the finding.",
	id: "imports/admin-paths",
	registrable: false,
});
