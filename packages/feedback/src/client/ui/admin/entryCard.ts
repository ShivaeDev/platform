import { DateTime } from "effect";
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { answerTo } from "#client/admin/answerTo.ts";
import type { FeedbackEntry } from "#feedbackEntry.ts";
import type { Inbox } from "#generated/Inbox.ts";

export type InboxClient = ContractClient<typeof Inbox>;

export function entryCard<M>(h: Html.H<M>, inbox: InboxClient, entry: FeedbackEntry) {
	const { appVersion, fromEmail, fromName, id, path, sentAt, steps, text } = entry;
	const known = [
		["Page", path],
		["Before", steps.join(", ")],
		["App", appVersion?.slice(0, 7) ?? ""],
	].filter(([, value]) => value !== "");
	return h.li
		.key(id)
		.class("bg-card min-w-0 space-y-3 rounded-lg border p-4 wrap-anywhere")
		.children(
			h.p.class("font-medium").children(fromName),
			h.p.class("whitespace-pre-wrap").children(text),
			h.dl
				.class("text-muted-foreground grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm")
				.children(
					h.dt("From"),
					h.dd(h.a.class("underline").attr("href", answerTo(entry)).children(fromEmail)),
					h.dt("Sent"),
					h.dd(DateTime.formatLocal(sentAt, { dateStyle: "medium", timeStyle: "short" })),
					...known.flatMap(([name, value]) => [h.dt(name), h.dd(value)]),
				),
			Button(h, "Done", { runs: send(inbox.done, { id }), variant: "outline" }).attr("aria-label", `Done: ${fromName}`),
		);
}
