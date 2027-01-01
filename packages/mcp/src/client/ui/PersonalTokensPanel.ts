import { DateTime } from "effect";
import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { List } from "@shivaedev/kit/List.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { NewPersonalToken } from "#client/ui/NewPersonalToken.ts";
import { programRow } from "#client/ui/programRow.ts";

function day(at: DateTime.Utc) {
	return DateTime.formatLocal(at, { dateStyle: "medium" });
}

const Tokens = part("PersonalTokens", {
	contract: PersonalTokens,
	queries: ({ api }) => ({ tokens: api.list.query() }),
	view: (h, { api, tokens }) =>
		tokens.length > 0
		&& List(h).children(
			tokens.map(({ createdAt, id, name, usedAt }) =>
				programRow(
					h,
					{ detail: `Created ${day(createdAt)} · ${usedAt === null ? "Never used" : `Last used ${day(usedAt)}`}`, id, name },
					Button(h, "Remove", { runs: send(api.revoke, { id }), variant: "outline" }).attr("aria-label", `Remove ${name}`),
				),
			),
		),
});

// For programs that cannot sign in. The server has to have `personalTokens`, and the app its contract in `connect`.
export function PersonalTokensPanel<M>(h: Html.H<M>) {
	return Stack(h).children(
		h.p
			.class("kit-hint")
			.children(
				"A program that cannot sign in takes a personal token instead. It can do what a connected program can, until you remove it or change your password.",
			),
		NewPersonalToken(h, {}),
		Tokens(h),
	);
}
