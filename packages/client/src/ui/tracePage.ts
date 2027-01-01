import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type BrowserTracingOptions, browserTracing } from "#adapters/browserTracing.ts";

let traced: { readonly page: Element; readonly options: BrowserTracingOptions } | undefined;
// One layer for the page: a second start, as after a phone's failed one, shares it instead of tracing twice. Nothing can take it out of the
// runtime, so in a story that runs after the page has gone it is empty.
const tracing = Layer.suspend(() => (traced?.page.isConnected === true ? browserTracing(traced.options) : Layer.empty));

export function tracePage(page: Element, options: BrowserTracingOptions) {
	traced = { options, page };
	Atom.runtime.addGlobalLayer(tracing);
}
