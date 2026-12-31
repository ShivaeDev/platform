// Meander, game/components/PlanShell/ImportDialog.tsx. A dialog with something to paste, which can be wrong.
import type { Html } from "effect/ui/html";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { api } from "#test/uses/api.ts";

const PlanCode = form(api.plans.import, (plans, { save }) => [
	plans.code("Plan code", { label: "hidden", placeholder: "MNDRPLAN1:…" }),
	save("Add to library"),
]);

export function ImportPlans<M>(h: Html.H<M>) {
	const button = Button(h, "Paste plans", { variant: "outline" });
	return Dialog(h, "Paste plans", { button, description: "Paste a plan code. Its plans are added; nothing is replaced." }, (close) => [
		PlanCode(h, { onEmit: { Saved: () => close }, props: {} }),
		Button(h, "Cancel", { variant: "ghost" }).on("click", close),
	]);
}
