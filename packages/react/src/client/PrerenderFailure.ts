import { Data } from "effect";

export class PrerenderFailure extends Data.TaggedError("PrerenderFailure")<{
	readonly message: string;
}> {}
