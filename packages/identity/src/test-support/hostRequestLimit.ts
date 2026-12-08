import { ByteSize, Effect } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";

// The auth routes read bodies within the server's limit and refuse every body without one, so hosts built outside appHost provide appHost's default.
export const hostRequestLimit = HttpRouter.middleware(
	(effect) => Effect.provideService(effect, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(1024 * 1024)),
	{ global: true },
);
