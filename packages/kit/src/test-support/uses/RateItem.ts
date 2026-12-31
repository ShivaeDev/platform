// Both, verdicts/client/RateDialog.tsx. A dialog around a form. Each title gets a form of its own.
import type { Html } from "effect/ui/html";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { api } from "#test/uses/api.ts";

const Rating = form(api.verdicts.rate, (rating, { save }) => [
	rating.stars("Stars", { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" }),
	rating.note("Your note", { placeholder: "What stayed with you?" }),
	save("Save rating", "Saving…"),
]);

interface Rated {
	readonly itemId: string;
	readonly partner: string;
	readonly revealed: boolean;
	readonly title: string;
}

export function RateItem<M>(h: Html.H<M>, { itemId, partner, revealed, title }: Rated) {
	const description = revealed ? `${partner} sees your change straight away.` : `Only you see it until ${partner} rates it too.`;
	return Dialog(h, `How was ${title}?`, { button: Button(h, "Rate it"), description }, (close) => [
		Rating(h, { onEmit: { Saved: () => close }, props: { itemId } }),
		Button(h, "Not now", { variant: "outline" }).on("click", close),
	]);
}
