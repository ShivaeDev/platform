import type { ComposerOptions } from "#Composer.ts";

export interface ChatOptions<T, M, A, Runs, Above, Beside, Empty, Failure> extends Omit<ComposerOptions<M, A, Runs, Above, Beside>, "runs"> {
	readonly earlier?: NoInfer<M> | false | undefined;
	readonly empty?: Empty | undefined;
	readonly failure?: Failure | undefined;
	// The words above the messages that follow, such as the day. They show where they change.
	readonly group?: (message: T) => string;
	readonly mine: (message: T) => boolean;
	// `false` where somebody may only read, and then there is no field.
	readonly runs: ComposerOptions<M, A, Runs, Above, Beside>["runs"] | false;
	readonly working?: string | false | null | undefined;
}
