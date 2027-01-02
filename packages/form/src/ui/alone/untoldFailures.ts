import { Cause, Effect, Formatter, Layer, Option } from "effect";
import { FailureReport } from "@shivaedev/client/ui/FailureReport.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";

// For these the corner says only that something went wrong, so the log says what. The cause alone prints no fields of an error.
export const untoldFailures = Layer.succeed(FailureReport, (cause) => {
	const error = Cause.findErrorOption(cause);
	const isTold = Option.exists(error, (each) => failureKind(each) !== "framework" && wordsOf(each) !== "");
	return isTold ? Effect.void : Effect.logError("A form failed", ...Option.toArray(Option.map(error, (each) => Formatter.formatJson(each))), cause);
});
