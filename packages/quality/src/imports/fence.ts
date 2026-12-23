import type { Examples, Fence, Target } from "#imports/fences/model.ts";

interface Demonstrable {
	readonly demonstratedBy: (examples: Examples) => Fence;
}

interface Prohibitions {
	readonly mayNotImport: (target: Target) => Demonstrable;
	readonly mayNotReach: (target: Target) => Demonstrable;
}

export function fence(name: string): { readonly because: (rationale: string) => { readonly from: (subject: Target) => Prohibitions } } {
	return {
		because: (rationale) => ({
			from: ({ selector: from }) => {
				function against(kind: "import" | "reach") {
					return ({ selector: to }: Target): Demonstrable => ({
						demonstratedBy: (examples) => ({ _tag: "Fence", examples, from, name, prohibition: { kind, to }, rationale }),
					});
				}
				return { mayNotImport: against("import"), mayNotReach: against("reach") };
			},
		}),
	};
}
