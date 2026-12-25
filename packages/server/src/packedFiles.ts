import { Effect } from "effect";
import { HttpPlatform, HttpServerRequest, HttpServerResponse } from "effect/http";

const packed = HttpServerResponse.setHeaders({ "content-encoding": "br", vary: "Accept-Encoding" });

// The build puts a smaller brotli copy beside each script and style. Whoever asks for a part of a file means a part of the plain one.
export const packedFiles = Effect.gen(function* () {
	const platform = yield* HttpPlatform.HttpPlatform;
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	if (headers.range !== undefined || !/\bbr\b/u.test(headers["accept-encoding"] ?? "")) {
		return platform;
	}
	return HttpPlatform.HttpPlatform.of({
		...platform,
		fileResponse: (file, settings) =>
			platform.fileResponse(`${file}.br`).pipe(
				Effect.map(packed),
				Effect.catch(() => platform.fileResponse(file, settings)),
			),
	});
});
