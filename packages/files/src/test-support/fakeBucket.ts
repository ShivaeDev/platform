import { createHash, createHmac } from "node:crypto";
import { Effect } from "effect";
import { type FakeHttpReply, type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

export const BUCKET = {
	"ACCESS_KEY_ID": "tid_story",
	"BUCKET": "saves-jdhhd8oe18xi",
	"ENDPOINT": "https://storage.example",
	"REGION": "auto",
	"SECRET_ACCESS_KEY": "tsec_story",
};
const HOST = `${BUCKET.BUCKET}.storage.example`;

function hmac(key: string | Buffer, text: string) {
	return createHmac("sha256", key).update(text).digest();
}

function sha256(data: string | Buffer) {
	return createHash("sha256").update(data).digest("hex");
}

// What S3 computes from the request it got, following "Signature Calculations for the Authorization Header" in the S3 API reference.
function expectedAuthorization({ body, headers, method, path }: FakeHttpRequest) {
	const time = String(headers["x-amz-date"]);
	const day = time.slice(0, "20260101".length);
	const scope = `${day}/${BUCKET.REGION}/s3/aws4_request`;
	const hash = sha256(body);
	const canonical = `${method}\n${path}\n\nhost:${HOST}\nx-amz-content-sha256:${hash}\nx-amz-date:${time}\n\nhost;x-amz-content-sha256;x-amz-date\n${hash}`;
	const key = hmac(hmac(hmac(hmac(`AWS4${BUCKET.SECRET_ACCESS_KEY}`, day), BUCKET.REGION), "s3"), "aws4_request");
	const signature = hmac(key, `AWS4-HMAC-SHA256\n${time}\n${scope}\n${sha256(canonical)}`).toString("hex");
	return `AWS4-HMAC-SHA256 Credential=${BUCKET.ACCESS_KEY_ID}/${scope}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${signature}`;
}

export const fakeBucket = Effect.gen(function* () {
	const stored = new Map<string, Buffer>();
	function answer(request: FakeHttpRequest, granted: () => FakeHttpReply): FakeHttpReply {
		return request.headers.authorization === expectedAuthorization(request)
			? granted()
			: { chunks: ["<Error><Code>SignatureDoesNotMatch</Code></Error>"], status: 403 };
	}
	const service = yield* fakeHttpService({
		routes: {
			get: {
				path: "/:name*",
				reply: (request) =>
					answer(request, () => {
						const bytes = stored.get(request.path);
						return bytes === undefined ? { chunks: ["<Error><Code>NoSuchKey</Code></Error>"], status: 404 } : { chunks: [bytes] };
					}),
			},
			put: {
				method: "PUT",
				path: "/:name*",
				reply: (request) =>
					answer(request, () => {
						stored.set(request.path, request.body);
						return {};
					}),
			},
		},
	});
	yield* routeOutbound({ [HOST]: service.url });
	return service.narrate;
});
