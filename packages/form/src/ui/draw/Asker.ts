import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";

// Stands in the place of a field whose choices are on their way or cannot be read, and says so as every part of a page does.
export const Asker = part("Choices of a field", {
	props: { query: Schema.Any },
	queries: ({ query }) => ({ value: query }),
	view: (h) => h.span.attr("hidden", ""),
});
