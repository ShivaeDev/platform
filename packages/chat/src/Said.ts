// One thing somebody said, as the page draws it. What an agent says comes in parts, in the order in which it said them.
export interface Said {
	readonly id: string;
	readonly mine: boolean;
	readonly parts: readonly SaidPart[];
}

export type SaidPart =
	| { readonly _tag: "Call"; readonly call: Call }
	| { readonly _tag: "Text"; readonly text: string }
	| { readonly _tag: "Thought"; readonly text: string };

interface Named {
	readonly id: string;
	readonly name: string;
	readonly title: string;
}

// What the agent does with a tool. `fits` says that it is what the toolkit declares, so a drawing can have it.
export type Call = Named &
	(
		| { readonly state: "writing" }
		| { readonly fits: boolean; readonly params: unknown; readonly progress: unknown; readonly state: "running" }
		| { readonly fits: boolean; readonly params: unknown; readonly result: unknown; readonly state: "done" }
		| { readonly failure: string; readonly params: unknown; readonly state: "failed" }
		| { readonly params: unknown; readonly state: "stopped" }
	);
