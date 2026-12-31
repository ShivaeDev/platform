import { defineRule } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";

export const serviceParameters = defineRule({
	check: (inputs) => packageFindings(inputs, "effect/service-parameters"),
	depth: "deep",
	description:
		"Functions and methods take services from Effect's environment, not as parameters.\n\nThe written type of each parameter decides, followed through aliases, constraints and properties that the repository declares: service keys, non-empty Contexts and the shapes that services declare in the same file are services; Effect and Stream requirements are computations. Service implementation methods, functions passed to a call, owned initializer state, Layer constructors, type predicates, registries and RPC clients held by plain functions outside Effect bodies, tags that name no service, such as RpcMiddleware.AnyService, and job queues are accepted. Within Effect code, test-support/ folders are exempt. adapters/ folders still follow this rule and the ambient runtime bans. No config exceptions or inline suppressions.",
	id: "effect/service-parameters",
	registrable: false,
});
