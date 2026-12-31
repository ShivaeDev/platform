import type { AgUiSchema } from "effect/ai";

export type Step =
	| { readonly _tag: "Answered"; readonly content: AgUiSchema.ToolMessage["content"]; readonly failed: boolean }
	| { readonly _tag: "Asked" | "Lost" | "Stopped" | "Writing" }
	| { readonly _tag: "Running"; readonly progress: unknown };

export interface CallPart {
	readonly _tag: "Call";
	readonly asked: string;
	readonly id: string;
	readonly name: string;
	readonly round: number;
	readonly step: Step;
}

export interface WordsPart {
	readonly _tag: "Text" | "Thought";
	readonly id: string;
	readonly round: number;
	readonly text: string;
}

export type Part = CallPart | WordsPart;

export type Turn =
	| { readonly _tag: "Mine"; readonly id: string; readonly text: string }
	| { readonly _tag: "Theirs"; readonly id: string; readonly parts: readonly Part[] };

// What happens right now. `Using`: the agent waits for tools of the page. A round is one answer of the model.
export type Now =
	| { readonly _tag: "Answering" | "Using"; readonly round: number; readonly run: string }
	| { readonly _tag: "Failed"; readonly why: string }
	| { readonly _tag: "Quiet" | "Stopped" };

export interface Talk {
	readonly now: Now;
	readonly threadId: string;
	readonly turns: readonly Turn[];
	readonly usage: readonly AgUiSchema.TokenUsage[];
}

// Nobody has said anything yet. The first question gives the thread its id.
export const newTalk: Talk = { now: { _tag: "Quiet" }, threadId: "", turns: [], usage: [] };
