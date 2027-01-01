import { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { placeNow } from "#naming/drawnIn.ts";
import { tellInside } from "#naming/idsInside.ts";
import { rowNow } from "#naming/inRow.ts";
import type { Name, Traits } from "#naming/Name.ts";
import { Place } from "#naming/Place.ts";

const NOBODY: Name = { opens: () => undefined, place: "", text: "" };
const memories = new WeakMap<object, Map<string, Place>>();

function nothing() {
	return View.text("");
}

// `h` is new for each drawing, and what `h.lazy` draws stays for as long as the component does.
function placesOf<M>(h: Html.H<M>) {
	const node = h.lazy(nothing);
	const owner = node === h.lazy(nothing) ? node : h;
	const places = memories.get(owner) ?? new Map<string, Place>();
	memories.set(owner, places);
	return places;
}

export function nameOf<M>(h: Html.H<M>, traits: Traits): Name {
	if (tellInside(traits.about)) {
		return NOBODY;
	}
	const places = placesOf(h);
	const at = placeNow();
	const place = places.get(at) ?? new Place(at);
	places.set(at, place);
	return place.add({ ...traits, about: `${rowNow()}${traits.about}` });
}
