import { Option, Schema } from "effect";
import { JobFailure } from "#JobFailure.ts";

const readStored = Schema.decodeUnknownOption(Schema.NullOr(Schema.Union([JobFailure, Schema.Struct({ value: JobFailure })])));
const unreadable: JobFailure = { _tag: "UnreadableFailure", message: "The stored failure could not be read." };

export function readJobFailure(output: unknown): JobFailure | null {
	const failure = Option.getOrElse(readStored(output), () => unreadable);
	return failure !== null && "value" in failure ? failure.value : failure;
}
