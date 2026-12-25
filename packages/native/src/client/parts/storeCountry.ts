import { Effect } from "effect";

// Apple answers for the store of one country, the American one unless the question names another.
export const storeCountry = Effect.sync(() => new Intl.Locale(navigator.language).region ?? "US");
