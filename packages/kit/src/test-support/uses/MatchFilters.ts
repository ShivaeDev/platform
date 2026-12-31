// Both, items/client/MatchFilterBar.tsx. Two bars with a choice for "any", and two boxes.
import { Equal } from "effect";
import type { Html } from "effect/ui/html";
import { Button } from "#Button.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choices } from "#Choices.ts";
import { Row } from "#Row.ts";

export interface Filters {
	readonly maxRuntime: 90 | 120 | 150 | null;
	readonly mediaType: "movie" | "tv" | null;
	readonly shortestFirst: boolean;
	readonly streaming: boolean;
}

export const ANY: Filters = { maxRuntime: null, mediaType: null, shortestFirst: false, streaming: false };
const TYPES = [
	[null, "All"],
	["movie", "Movies"],
	["tv", "Series"],
] as const;
const LENGTHS = [
	[null, "Any length"],
	[90, "Up to 1½ h"],
	[120, "Up to 2 h"],
	[150, "Up to 2½ h"],
] as const;

export function MatchFilters<M>(h: Html.H<M>, { filters, onChange }: { readonly filters: Filters; readonly onChange: (filters: Filters) => M }) {
	const { maxRuntime, mediaType, shortestFirst, streaming } = filters;
	function sets(change: Partial<Filters>) {
		return onChange({ ...filters, ...change });
	}
	return Row(h).children(
		Choices(h, "Type", TYPES, { onPick: (picked) => sets({ mediaType: picked }), value: mediaType }),
		Choices(h, "Length", LENGTHS, { onPick: (picked) => sets({ maxRuntime: picked }), value: maxRuntime }),
		Checkbox(h, "Shortest first")
			.checked(shortestFirst)
			.on("change", ({ checked }) => sets({ shortestFirst: checked })),
		Checkbox(h, "Streams in Ireland")
			.checked(streaming)
			.on("change", ({ checked }) => sets({ streaming: checked })),
		!Equal.equals(filters, ANY) && Button(h, "Clear", { variant: "ghost" }).on("click", onChange(ANY)),
	);
}
