import type { AtomRegistry } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SendWithItsInput } from "@shivaedev/kit/pressing/Pressing.ts";
import { writingBox } from "#composer/writingBox.ts";
import type { DraftText } from "#Draft.ts";
import type { Drawn } from "#Drawn.ts";

export interface ComposerOptions<M, A, Runs, Above, Beside> {
	readonly above?: Above | undefined;
	readonly beside?: Beside | undefined;
	// Tells this field from every other one of the app, such as the id of the conversation. What somebody wrote is kept under it until it is sent.
	readonly key: string;
	readonly onDone?: NoInfer<M> | ((value: A) => NoInfer<M>) | undefined;
	readonly placeholder?: string | undefined;
	readonly runs: (message: Pick<DraftText, "id" | "text">) => SendWithItsInput<A, Runs>;
	readonly suggests?: readonly string[] | undefined;
	readonly withoutText?: boolean;
}

// TypeScript prints this name where `onDone` stands before `runs` and says nothing of what it gets.
export interface SayWhatOnDoneGetsSuchAsIdString {
	readonly never: never;
}

export function Composer<
	M,
	A = SayWhatOnDoneGetsSuchAsIdString,
	Runs = never,
	const Above extends Drawn<M, unknown> = never,
	const Beside extends Drawn<M, unknown> = never,
>(
	h: Html.H<M>,
	words: string,
	options: ComposerOptions<M, A, Runs, Above, Beside>,
): View.Content<M, AtomRegistry.AtomRegistry | Runs | View.Requirements<Above | Beside>> {
	return writingBox(h, words, options, { arrived: [], busy: false, stops: undefined });
}
