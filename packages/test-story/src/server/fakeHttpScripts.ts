import * as Effect from "effect/Effect";
import { fakeHttpSelection } from "#server/fakeHttpSelection.ts";
import type { FakeHttpFault, FakeHttpRequest, FakeHttpScript, FakeHttpScriptOptions } from "#server/fakeHttpService.ts";

export function fakeHttpScripts(tell: (line: string) => void) {
	const scripts = new Set<{ selection: ReturnType<typeof fakeHttpSelection>; fault: FakeHttpFault; repeat: boolean }>();
	return {
		make: (route: string, fault: FakeHttpFault, { params, repeat = false }: FakeHttpScriptOptions = {}): Effect.Effect<FakeHttpScript> =>
			Effect.sync(() => {
				const selection = fakeHttpSelection(route, params);
				const script = { fault, repeat, selection };
				scripts.add(script);
				tell(`fake HTTP ${selection.label} will fault ${fault.kind} ${repeat ? "until lifted" : "once"}`);
				return {
					lift: Effect.sync(() => {
						if (scripts.delete(script)) {
							tell(`fake HTTP ${selection.label} fault ${fault.kind} lifted`);
						}
					}),
				};
			}),
		take: (route: string, request: FakeHttpRequest) => {
			for (const script of scripts) {
				if (script.selection.matches(route, request)) {
					if (!script.repeat) {
						scripts.delete(script);
					}
					return script.fault;
				}
			}
			return undefined;
		},
	};
}
