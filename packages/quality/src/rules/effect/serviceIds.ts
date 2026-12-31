import { defineRule } from "#rule.ts";
import { serviceIdFindings } from "#serviceIdFindings.ts";

export const serviceIds = defineRule({
	check: serviceIdFindings,
	description:
		"Service, Reference and RPC middleware ids start with the owning package's name and a slash. Prefix the id and update its references.\n\nThe rule reads literal ids of Context.Service, Context.Reference, defineService and RPC middleware in workspace packages under packages/. Includes adapters and tests; computed ids, files without a named workspace owner and files outside packages/ are not checked. No config exceptions or inline suppressions.",
	id: "effect/service-ids",
	needs: "type-checker",
	registrable: false,
});
