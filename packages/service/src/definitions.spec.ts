import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { serviceCompiler } from "#test/serviceCompiler.ts";

serviceCompiler.it("the compiler accepts valid definitions and says what is wrong with each other one", [], function* ({ compile, says }) {
	yield* compile();

	yield* outcomes([
		["definitions with failures, scoped calls, a generic method and private state", () => says("valid"), ""],
		[
			"a method that reads an undeclared service",
			() => says("invalid/methodRequirements"),
			expect.stringContaining('MethodHasUndeclaredServiceRequirements<"read", Secret>'),
		],
		[
			"a method that reads two, and may read declared ones and its caller's scope",
			() => says("invalid/methodRequirements"),
			expect.stringContaining('MethodHasUndeclaredServiceRequirements<"write", Reactivity | Secret>'),
		],
		[
			"an initializer that reads an undeclared service",
			() => says("invalid/initializerRequirement"),
			expect.stringContaining("InitializerHasUndeclaredServiceRequirements"),
		],
		["a required Scope", () => says("invalid/scopeRequirement"), expect.stringContaining("ScopeCannotBeDeclaredAsServiceRequirement")],
		["an Effect in place of a method", () => says("invalid/methodValue"), expect.stringContaining("ServiceMembersMustBeMethods")],
		["an unmarked generic method", () => says("invalid/generic"), expect.stringContaining("GenericOrStructurallyOverloadedMethodsAreUnsupported")],
		[
			"an overload that hides an undeclared service",
			() => says("invalid/overloaded"),
			expect.stringContaining("GenericOrStructurallyOverloadedMethodsAreUnsupported"),
		],
	]);
});
