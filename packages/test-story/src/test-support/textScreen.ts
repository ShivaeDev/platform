import { Effect } from "effect";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";

export const textScreen = storyKit({
	*create() {
		const root = document.createElement("main");
		root.innerHTML = `<article><header><h2>Today's news</h2></header><p>Read the latest stories.</p><footer><button>Read more</button></footer></article>
			<p id="inline">Read <em>today's</em> news<strong>!</strong></p>
			<section id="surrounded">Before<div>Inside</div>After</section>
			<section id="styled" style="text-transform: uppercase"><span style="display: block">First</span><span style="display: block">Second</span><p style="display: inline">Joined</p><p style="display: inline">Together</p><svg><text>Icon</text></svg></section>
			<p id="broken">First<br>Second</p>
			<p id="hidden">Read<span style="display: none"><span style="display: block">Hidden</span></span>more</p>
			<section id="spaced"><p>First </p><p>Second</p></section>`;
		document.body.append(root);
		yield* Effect.addFinalizer(() => Effect.sync(() => root.remove()));
		return { root };
	},
	inspect: ({ root }) => ({ screen: root.innerHTML }),
	name: "screen text",
	stages: [],
	verbs: ({ root }, story) => screenDriver({ root, tell: story.tell }),
});
