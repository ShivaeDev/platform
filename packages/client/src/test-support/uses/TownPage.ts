// Both, which town a list is near: src/modules/places/client/TownSheet.tsx. The search runs when the typing rests. When the geocoder is down, the
// failure stands below the box, and the box and what was typed stay.
import { identity } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { rested } from "@shivaedev/client/ui/rested.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Failure } from "@shivaedev/kit/Failure.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

const TownChoice = part("TownChoice", {
	queries: ({ typed }) => {
		const words = typed.trim();
		return { towns: words.length < 3 ? null : asResult(rested(api.places.towns.query({ words }))) };
	},
	state: { chosen: identity<string | null>(null), typed: "" },
	view: (h, { chosen, refresh, set, towns, typed }) => [
		chosen !== null && h.p(`Near ${chosen}.`),
		Input(h, "Town")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
		towns !== null
			&& AsyncResult.match(towns, {
				onFailure: () => Failure(h, "The towns could not be looked up.", { retry: refresh }),
				onInitial: () => h.p("Looking…"),
				onSuccess: ({ value }) =>
					value.length === 0
						? h.p(`No town called “${typed}”.`)
						: h.ul.attr("aria-label", "Towns found").children(
								...value.map((town) =>
									h.li.key(town).children(
										Button(h, town, {
											onDone: set({ chosen: town, typed: "" }),
											runs: send(api.places.setTown, { town }),
										}),
									),
								),
							),
			}),
	],
});

export const TownPage = page("/town", {
	title: "Which town are you near?",
	view: (h, { title }) => h.main(h.h1(title), TownChoice(h)),
	who: "signedIn",
});
