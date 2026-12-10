import { Effect } from "effect";
import { type HttpVisitorOptions, httpVisitor } from "#server/httpVisitor.ts";
import { storyKit } from "#server/storyKit.ts";
import { rpcVisitorHost, Visits } from "#test/rpcVisitorHost.ts";

export const rpcVisitorApp = storyKit({
	*create() {
		const upstream = yield* rpcVisitorHost();
		return { upstream, visitors: new Map<string, Effect.Success<ReturnType<typeof httpVisitor>>>() };
	},
	name: "HTTP visitor RPC",
	stages: ["visitors"],
	verbs: ({ visitors }, story) => ({
		as: (name: string) => {
			const client = visitors.get(name);
			if (client === undefined) {
				throw new Error(`No HTTP visitor named ${name}.\nhelp: Open the visitor in a story trait before using as(name).`);
			}
			return {
				asksWhoCalls: () => {
					story.tell(`${name} calls whoCalls over WebSocket RPC`);
					return client.rpc(Visits).pipe(Effect.flatMap((rpc) => rpc.whoCalls()));
				},
				receivesCookies: (cookies: readonly string[]) => {
					story.tell(`${name} receives cookies from /cookies`);
					return client.request("/cookies", { body: JSON.stringify(cookies), method: "POST" }).pipe(Effect.asVoid);
				},
			};
		},
	}),
});

export function rpcVisitor(name: string, options: HttpVisitorOptions = { baseUrl: "https://app.example" }) {
	return rpcVisitorApp.trait("visitors", `${name} visits the app`, function* ({ upstream, visitors }) {
		visitors.set(name, yield* httpVisitor(upstream, options));
	});
}
