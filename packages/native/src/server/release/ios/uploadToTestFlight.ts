import { Effect, Ref } from "effect";
import type { Arrival } from "#server/release/Arrival.ts";
import { buildTool, printed } from "#server/release/buildTool.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import type { AppleKey } from "#server/release/ios/AppleKey.ts";
import { type ReleaseRequest, released } from "#server/release/Request.ts";

export const uploadToTestFlight = Effect.fn("Native.uploadToTestFlight")(function* (
	request: ReleaseRequest,
	{ file: keyPath, id, issuer }: AppleKey,
	file: string,
	arrival: Ref.Ref<Arrival>,
) {
	yield* Ref.set(arrival, "unknown");
	const login = ["--api-key", id, "--api-issuer", issuer, "--p8-file-path", keyPath];
	const { stderr, stdout } = yield* buildTool("The upload", "xcrun", ["altool", "--upload-app", "-f", file, "-t", "ios", ...login]);
	// altool has also ended a failed upload as if all went well.
	if (/\bFAILED with\b/u.test(`${stdout}\n${stderr}`)) {
		return yield* new ReleaseFailed({ message: `The upload failed:\n${printed(`${stdout}\n${stderr}`)}` });
	}
	return `App Store Connect took ${released(request)}. It appears in App Store Connect > TestFlight once Apple has processed it, usually within half an hour`;
});
