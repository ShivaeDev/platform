// Tally, client/flaky/Screen.tsx. Tally says 29 times why a card is empty, and only some have a title or something to do.
import type { Html } from "effect/ui/html";
import { ButtonLink } from "#ButtonLink.ts";
import { Card } from "#Card.ts";
import { EmptyState } from "#EmptyState.ts";

export function NoFlakyTests<M>(h: Html.H<M>, { repository, on }: { readonly on: boolean; readonly repository: string }) {
	return Card(h, "Flaky tests", { description: "Tests that failed and then passed without a change" }).children(
		on
			? EmptyState(h, "No flaky tests", { description: "Every failure of the last 30 days had a cause." })
			: EmptyState(h, "Nothing arrives", { description: `Tally does not hear from ${repository} yet.` }).children(
					ButtonLink(h, "Turn it on", { href: `/${repository}/settings`, variant: "outline" }),
				),
	);
}
