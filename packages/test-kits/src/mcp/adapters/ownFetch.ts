import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";

// While a DOM story runs, the global fetch belongs to the page and sends the person's cookies. Another program keeps the one from before.
export const ownFetch = Layer.succeed(FetchHttpClient.Fetch, globalThis.fetch);
