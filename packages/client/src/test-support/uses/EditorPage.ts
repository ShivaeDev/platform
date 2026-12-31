// Meander's CMS, an entry: cms/src/client/hooks/useDescriptorEditor.ts. The refusal brings the version that somebody saved meanwhile. The page shows it
// beside what was typed, and "Save mine anyway" saves over it.
import { Effect, identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Textarea } from "@shivaedev/kit/Textarea.ts";
import { api } from "#test/uses/api/api.ts";
import type { Version } from "#test/uses/records.ts";

function save(input: { readonly basedOn: number; readonly text: string }) {
	return api.descriptors.update.run(input).pipe(
		Effect.as(null),
		Effect.catchTag("EditedMeanwhile", ({ current }) => Effect.succeed(current)),
	);
}

export const EditorPage = page("/editor/:slug", {
	queries: ({ params: { slug } }) => ({ entry: api.descriptors.current.query({ slug }) }),
	state: { draft: identity<{ readonly basedOn: number; readonly text: string } | null>(null), meanwhile: identity<Version | null>(null) },
	title: "Entry",
	view: (h, { draft, entry, meanwhile, set, title }) => {
		const text = draft?.text ?? entry.text;
		function saves(words: string, basedOn: number) {
			return Button(h, words, {
				onDone: (newer) => (newer === null ? set({ draft: null, meanwhile: null }) : set({ meanwhile: newer })),
				runs: send(save, { basedOn, text }),
			});
		}
		return h.main(
			h.h1(title),
			Textarea(h, "Text")
				.value(text)
				.on("input", ({ value }) => set({ draft: { basedOn: draft?.basedOn ?? entry.version, text: value } })),
			meanwhile === null
				? saves("Save", draft?.basedOn ?? entry.version)
				: [h.p(`${meanwhile.by} saved this meanwhile: ${meanwhile.text}`), saves("Save mine anyway", meanwhile.version)],
		);
	},
	who: "signedIn",
});
