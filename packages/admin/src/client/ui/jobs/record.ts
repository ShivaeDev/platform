import { type DateTime, Effect, Option } from "effect";
import { Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import type { AdminJob } from "#client/AdminJob.ts";
import { failureOf, reasonOf } from "#client/jobFailure.ts";

const BringIntoView = Mount.make("AdminBringJobIntoView", {}, (record: HTMLElement) =>
	Effect.andThen(
		Effect.sync(() => record.closest("section")?.scrollIntoView({ block: "start" })),
		Effect.never,
	),
);

function box<M>(h: Html.H<M>, content: string) {
	return h.pre.class("bg-background rounded-md border p-3 text-xs wrap-anywhere whitespace-pre-wrap").children(content);
}

function orDash<M>(h: Html.H<M>, time: Option.Option<DateTime.DateTime>) {
	return Option.match(time, { onNone: () => "—", onSome: (at) => Timestamp(h, at) });
}

// All that is known about one job. It opens below the list, which on a phone is below the screen.
export function jobRecord<M, C extends View.Content<M, unknown> | false>(h: Html.H<M>, job: AdminJob, action: C) {
	const failure = failureOf(job);
	const isCopy = "sourceId" in job;
	const course = [
		["Started", orDash(h, job.startedOn)],
		["Finished", orDash(h, job.completedOn)],
		["State", job.state],
		["Tries", `${job.attempt} of ${job.retryLimit + 1}`],
	] as const;
	function part(title: string) {
		return h.h3.class("font-medium").children(title);
	}
	return h.div
		.class("bg-card min-w-0 space-y-4 rounded-lg border p-4 wrap-anywhere")
		.onMount(BringIntoView())
		.children(
			Facts(h, [["Created", Timestamp(h, job.createdOn)], ...(isCopy ? [] : course), ["Queue", job.queue], ["Job", job.id]]),
			part("Reason"),
			h.div
				.class("space-y-1")
				.children(h.p(reasonOf(failure)), failure?.rootCause !== undefined && h.p.class("text-muted-foreground text-sm").children(failure.message)),
			part("Contents"),
			box(h, Option.match(job.data, { onNone: () => "Its contents no longer fit its queue.", onSome: (data) => JSON.stringify(data, null, 2) })),
			part("Output"),
			box(h, JSON.stringify(job.output, null, 2)),
			isCopy && part("Copy of"),
			isCopy && h.p.class("text-sm").children(Option.getOrElse(job.sourceId, () => "Unknown original")),
			isCopy && box(h, JSON.stringify(job.sourceOutput, null, 2)),
			action,
		);
}
