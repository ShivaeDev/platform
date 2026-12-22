import { defineRule } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";

export const serviceParameters = defineRule({
	check: (inputs) => packageFindings(inputs, "effect/service-parameters"),
	depth: "deep",
	description:
		"Functions and methods take services from Effect's environment. The written type of each parameter decides, followed through aliases, constraints and properties that the repository declares: service keys, non-empty Contexts and the shapes that services declare in the same file are services; Effect and Stream requirements are computations. Service implementation methods, callbacks, owned initializer state, Layer constructors, type predicates, registries and RPC clients held by plain functions outside Effect bodies, and tags only handed to middleware declarations or Context.pick, besides comparing them with undefined or null, are accepted. Within Effect code, test-support/ folders are exempt. adapters/ folders still follow this rule and the ambient runtime bans. No config exceptions or inline suppressions; baseline existing debt.",
	id: "effect/service-parameters",
	registrable: false,
});
