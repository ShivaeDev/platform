import { readApis } from "#test/http-client/readApis.ts";

export function answersWithoutBody(status: number) {
	return readApis.trait("routes", `the outside API answers with HTTP ${status} and no body`, ({ replies }) => {
		replies.body = { status };
	});
}

export function answersInText(text: string) {
	return readApis.trait("routes", `the outside API answers in plain text with ${JSON.stringify(text)}`, ({ replies }) => {
		replies.body = { chunks: [text], headers: { "content-type": "text/plain" } };
	});
}

export function withheldPromotion(phase: "headers" | "body") {
	return readApis.trait("routes", `the outside API withholds the ${phase} of its answer to a promotion`, ({ remote }) =>
		phase === "headers" ? remote.hold("promotion") : remote.stall("promotion"),
	);
}
