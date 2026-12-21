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

export const unansweredPromotion = readApis.trait("routes", "the outside API does not answer a promotion", ({ remote }) => remote.hold("promotion"));
