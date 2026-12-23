export interface Listed {
	readonly kind: "files" | "folders" | "modules" | "packages" | "scopes";
	readonly names: readonly string[];
}

export type Selector =
	| Listed
	| { readonly kind: "anything" }
	| { readonly kind: "anyOf"; readonly members: readonly Selector[] }
	| { readonly kind: "except"; readonly base: Selector; readonly excluded: readonly Selector[] }
	| { readonly kind: "workspace" };

export interface Target {
	readonly except: (...excluded: readonly Target[]) => Target;
	readonly selector: Selector;
}

export interface External {
	readonly external: string;
}

export type ExampleStep = string | External;

export type Chain = readonly [string, ...string[], ExampleStep];

export interface Examples {
	readonly illegal: Chain;
	readonly legal: Chain;
}

export interface Fence {
	readonly _tag: "Fence";
	readonly examples: Examples;
	readonly from: Selector;
	readonly name: string;
	readonly prohibition: { readonly kind: "import" | "reach"; readonly to: Selector };
	readonly rationale: string;
}
