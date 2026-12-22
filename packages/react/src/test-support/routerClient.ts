import { Deferred, Effect, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { Forbidden, NotFound, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { layerLiveMemoryProtocol } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";

export class NoteMissing extends Schema.TaggedError<NoteMissing>()("NoteMissing", { id: Schema.String }) {}
const Get = query("get", {
	payload: { id: Schema.String, page: Schema.Number },
	readPolicy: ({ id }) => Effect.succeed(id !== "refused"),
	reads: () => [],
	rejections: { Forbidden, NoteMissing, NotFound, Unauthorized },
	success: Schema.Struct({ id: Schema.String, title: Schema.String }),
});
const Notes = contract("routerNotes", { queries: [Get] });
export type NoteFailure = Forbidden | NoteMissing | NotFound | Unauthorized;

export function routerClient() {
	const frames: string[] = [];
	const calls: { readonly id: string; readonly page: number }[] = [];
	const waiting = new Set<{ readonly count: number; readonly arrived: () => void }>();
	function requestArrives(count: number) {
		return new Promise<void>((resolve) => {
			const waiter = { arrived: resolve, count };
			waiting.add(waiter);
			if (calls.length >= count) {
				waiting.delete(waiter);
				resolve();
			}
		});
	}
	let builds = 0;
	const gates = new Map<string, Deferred.Deferred<{ readonly id: string; readonly title: string }, NoteFailure>>();
	function gate(id: string, page = 1) {
		let value = gates.get(`${id}:${page}`);
		if (value === undefined) {
			value = Effect.runSync(Deferred.make<{ readonly id: string; readonly title: string }, NoteFailure>());
			gates.set(`${id}:${page}`, value);
		}
		return value;
	}
	const handlers = Notes.application.toLayer(
		Effect.sync(() => {
			builds += 1;
			return Notes.application.of({
				"routerNotes.get": ({ id, page }) => {
					calls.push({ id, page });
					for (const waiter of waiting) {
						if (!(calls.length >= waiter.count)) {
							continue;
						}
						waiting.delete(waiter);
						waiter.arrived();
					}
					return Deferred.await(gate(id, page));
				},
			});
		}),
	);
	return {
		api: makeClient({ routerNotes: Notes }, { protocol: layerLiveMemoryProtocol(Notes, handlers) }).api.routerNotes,
		builds: () => builds,
		calls,
		frames,
		gate,
		next: (id: string, page = 1) => gates.delete(`${id}:${page}`),
		requestArrives,
	};
}
