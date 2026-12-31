import * as Cause from "effect/Cause";

// A failed expectation in a captured body belongs to the story. As an outcome it would pass wherever the spec does not read it.
export function rethrowFailedExpectation(cause: Cause.Cause<unknown>): void {
	for (const reason of cause.reasons) {
		if (Cause.isDieReason(reason) && reason.defect instanceof Error && reason.defect.name === "AssertionError") {
			throw reason.defect;
		}
	}
}
