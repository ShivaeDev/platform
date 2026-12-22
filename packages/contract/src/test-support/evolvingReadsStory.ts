import { Deferred, Effect, Fiber, Match, SubscriptionRef } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { answered, shown } from "#test/answers.ts";
import { records } from "#test/derivedReadsContract.ts";
import { derivedDatabase, testDatabase } from "#test/derivedReadsData.ts";
import type { Delivery } from "#test/evolvingReadsContract.ts";
import { evolvingReadsEngine } from "#test/evolvingReadsEngine.ts";
import { type Mark, markQuery, reRead } from "#test/reRead.ts";
import { settled } from "#test/settled.ts";

const renderDelivery = Match.type<QueryUpdate>().pipe(
	Match.tagsExhaustive({
		QueryReadDenied: () => ["timeline read denied"],
		Result: ({ query, value }) => (query === "barrier" ? [] : [`${query}: ${JSON.stringify(value)}`]),
		Synced: () => [],
		Syncing: () => [],
		Unchanged: ({ queryIndex }) => (queryIndex === 2 ? [] : ["pushed timeline unchanged"]),
	}),
);

export const evolvingReadsStory = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const engine = yield* evolvingReadsEngine;
		const marked: { mark: Mark | undefined } = { mark: undefined };
		const recordList: Atom.Atom<AsyncResult.AsyncResult<readonly string[], unknown>> = engine.api.barrier.query();
		return { ...engine, ...marked, recordList, view: engine.api.timeline.query({ scope: "alice" }) };
	},
	inspect: ({ registrations }) => ({ registrations: [...registrations] }),
	layer: derivedDatabase,
	name: "evolving timeline dependencies over PostgreSQL and WebSocket",
	runIf: testDatabase,
	stages: ["view"],
	verbs: (engine, story) => ({
		addRecord: (listId: number, id: number, body: string) => {
			story.tell(`a writer adds record ${id} to list ${listId}`);
			return engine.rpc("evolving.addRecord", { body, id, listId });
		},
		create: (id: number, body: string) => {
			story.tell(`alice creates list ${id} with its first record ${body}`);
			return engine.rpc("evolving.create", { body, id, scope: "alice" });
		},
		delivered: () => Effect.map(SubscriptionRef.get(engine.updates), (all) => all.flatMap(renderDelivery)),
		edit: (id: number, body: string) => {
			story.tell(`a writer commits record ${id} as ${body}`);
			engine.mark = markQuery(engine.registry, engine.view);
			return engine.rpc("evolving.edit", { body, id });
		},
		failDiscovery: () => {
			story.tell("the subscription's list relation becomes unavailable");
			return engine.sql`drop table lists cascade`;
		},
		holdTimelineRead: () =>
			Effect.gen(function* () {
				story.tell("the server's next timeline read waits once it has its rows");
				engine.timelineRead.reached = yield* Deferred.make<void>();
				engine.timelineRead.armed = true;
				yield* engine.timelineRead.gate.close;
			}),
		joinEmptyList: (id: number) => {
			story.tell(`alice joins empty list ${id}`);
			engine.mark = markQuery(engine.registry, engine.view);
			return engine.rpc("evolving.join", { id, scope: "alice" });
		},
		lastDelivered: (query: Delivery) =>
			Effect.map(SubscriptionRef.get(engine.updates), (all) => {
				const result = all.findLast((update) => update._tag === "Result" && update.query === query);
				return result?._tag === "Result" ? result.value : "nothing delivered";
			}),
		leave: (id: number) => {
			story.tell(`alice leaves list ${id}`);
			return engine.rpc("evolving.leave", { id, scope: "alice" });
		},
		listsReturn: () => {
			story.tell("the lists table is readable again");
			return engine.sql`alter table lists_unavailable rename to lists`;
		},
		listsUnavailable: () => {
			story.tell("the server can no longer read the lists table");
			return engine.sql`alter table lists rename to lists_unavailable`;
		},
		recordsShow: () => Effect.sync(() => shown(engine.registry.get(engine.recordList), (rows) => rows.join(", "))),
		refresh: () => {
			story.tell("alice refreshes her timeline");
			engine.mark = markQuery(engine.registry, engine.view);
			engine.registry.refresh(engine.view);
		},
		refreshed: () => reRead(engine.registry, engine.view, engine.mark),
		registered: (id: number) => Effect.sync(() => (engine.registrations.get(readKeys([records.bucket.listId(id)])[0]) ?? 0) > 0),
		releaseTimelineRead: () => {
			story.tell("the server's timeline read continues");
			return engine.timelineRead.gate.open;
		},
		shown: () => Effect.flatMap(settled(engine.registry, engine.view), () => AtomRegistry.getResult(engine.registry, engine.view)),
		subscriptionEnd: () => answered(Fiber.join(engine.finished), () => "completed"),
		timelineReadWaiting: () =>
			Effect.suspend(() =>
				engine.timelineRead.reached === undefined ? Effect.die("No timeline read is held") : Deferred.await(engine.timelineRead.reached),
			),
		timelineShows: () => Effect.sync(() => shown(engine.registry.get(engine.view), (rows) => rows.join(", "))),
		untilBarrier: (body: string) =>
			until(
				SubscriptionRef.changes(engine.updates),
				(all) =>
					all.some((update) => update._tag === "Result" && update.query === "barrier" && Array.isArray(update.value) && update.value.includes(body)),
				{ name: `socket barrier sees ${body}` },
			),
		untilRecordsShow: (body: string) =>
			until(AtomRegistry.toStreamResult(engine.registry, engine.recordList), (rows) => rows.includes(body), { name: `record list shows ${body}` }),
		untilShown: (body: string) =>
			until(AtomRegistry.toStreamResult(engine.registry, engine.view), (rows) => rows.includes(body), { name: `timeline shows ${body}` }),
		untilTimeline: (rows: readonly string[]) =>
			until(
				SubscriptionRef.changes(engine.updates),
				(all) => {
					const result = all.findLastIndex(
						(update) => update._tag === "Result" && update.query === "pushed" && JSON.stringify(update.value) === JSON.stringify(rows),
					);
					return (
						result !== -1
						&& all.some((update) => update._tag === "Result" && update.query === "timeline" && JSON.stringify(update.value) === JSON.stringify(rows))
					);
				},
				{ name: "both timelines receive their refresh" },
			),
	}),
});

export const watchingTimelineAndRecords = evolvingReadsStory.trait(
	"view",
	"alice opens her timeline and the record list on one client",
	function* (engine) {
		engine.registry.mount(engine.view);
		engine.registry.mount(engine.recordList);
		yield* settled(engine.registry, engine.view);
		yield* settled(engine.registry, engine.recordList);
	},
);

export function watchingTimeline(delivery: Delivery) {
	return evolvingReadsStory.trait("view", `alice opens her ${delivery} timeline`, function* (engine) {
		engine.view = engine.api[delivery].query({ scope: "alice" });
		engine.registry.mount(engine.view);
		yield* settled(engine.registry, engine.view);
	});
}
