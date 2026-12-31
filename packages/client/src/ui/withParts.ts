import type { AppPart } from "#ui/AppPart.ts";
import type { FailureView } from "#ui/failureView.ts";

export function withParts(failure: FailureView, parts: readonly AppPart[]): FailureView {
	const besides = parts.flatMap(({ besideCrash }) => besideCrash ?? []);
	return (h, failed) => {
		const { crash, whole } = failed;
		if (besides.length === 0 || !whole || crash === undefined) {
			return failure(h, failed);
		}
		return h.div.children(
			failure(h, failed),
			besides.map((beside) => beside(h, crash)),
		);
	};
}
