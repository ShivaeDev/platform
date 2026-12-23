import { Schema } from "effect";
import type { Fence, Selector } from "#imports/fences/model.ts";

const SelectorInput: Schema.Codec<Selector> = Schema.suspend(() =>
	Schema.Union([
		Schema.Struct({ kind: Schema.Literals(["anything", "workspace"]) }),
		Schema.Struct({ kind: Schema.Literal("anyOf"), members: Schema.Array(SelectorInput) }),
		Schema.Struct({ base: SelectorInput, excluded: Schema.Array(SelectorInput), kind: Schema.Literal("except") }),
		Schema.Struct({ kind: Schema.Literals(["files", "folders", "modules", "packages", "scopes"]), names: Schema.Array(Schema.String) }),
	]),
);

const ExampleStep = Schema.Union([Schema.String, Schema.Struct({ external: Schema.String })]);

const Chain = Schema.TupleWithRest(Schema.Tuple([Schema.String]), [Schema.String, ExampleStep]);

const FenceInput: Schema.Codec<Fence> = Schema.Struct({
	_tag: Schema.Literal("Fence"),
	examples: Schema.Struct({ illegal: Chain, legal: Chain }),
	from: SelectorInput,
	name: Schema.String,
	prohibition: Schema.Struct({ kind: Schema.Literals(["import", "reach"]), to: SelectorInput }),
	rationale: Schema.String,
});

export const Declarations = Schema.Array(FenceInput);
