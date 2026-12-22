import { Option, Schema } from "effect";
import { failureText } from "@shivaedev/test-kits/jobs/testingIdle.ts";

const decodeDeferral = Schema.decodeUnknownOption(Schema.Struct({ jobDeferral: Schema.Struct({ reason: Schema.String }) }));

// A delivery put off until a set time keeps its reason beside that time, and any other failed attempt keeps its error.
export function deliveryFailure(output: unknown) {
	return Option.match(decodeDeferral(output), { onNone: () => failureText(output), onSome: ({ jobDeferral }) => jobDeferral.reason });
}
