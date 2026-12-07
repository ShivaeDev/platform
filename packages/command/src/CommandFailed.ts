import { Schema } from "effect";

// Arguments stay out: callers pass connection URLs and tokens on the command line, and this failure reaches logs.
export class CommandFailed extends Schema.TaggedError<CommandFailed>()("CommandFailed", {
	command: Schema.String,
	exitCode: Schema.Number,
	message: Schema.String,
	stderr: Schema.String,
}) {}
