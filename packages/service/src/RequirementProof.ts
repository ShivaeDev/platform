import type { Context, Scope } from "effect";

export type RequirementRecord = readonly Context.Service.Any[];

export type RequirementsOf<TRequirements extends RequirementRecord> = Context.Service.Identifier<TRequirements[number]>;

interface ScopeCannotBeDeclaredAsServiceRequirement {
	readonly _serviceDefinitionError: "Scope.Scope is caller-owned and cannot be declared as a service requirement";
}

type ProveRequirement<TRequirement> = TRequirement extends Context.Service.Any
	? [Context.Service.Identifier<TRequirement>] extends [never]
		? TRequirement
		: Context.Service.Identifier<TRequirement> extends Scope.Scope
			? ScopeCannotBeDeclaredAsServiceRequirement
			: TRequirement
	: never;

export type RequirementProof<TRequirements extends RequirementRecord> = {
	readonly [TIndex in keyof TRequirements]: ProveRequirement<TRequirements[TIndex]>;
};
