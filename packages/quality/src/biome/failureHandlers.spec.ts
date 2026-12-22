import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const RETITLE = {
	content: [
		"export function Retitle() {",
		'\tconst save = useAction(client.notes.rename, { failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) } });',
		'\tconst remove = useAction(client.notes.remove, { failures: { Conflict: () => ({ message: "Someone else removed it" }) } });',
		"\treturn <Form remove={remove} save={save} />;",
		"}",
		"function useRetitle() {",
		'\treturn useAction(client.notes.rename, { failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) } });',
		"}",
		"",
	].join("\n"),
	path: "src/Retitle.tsx",
};

biomeStory.it(
	"Biome under Quality's preset reports nothing for failure handlers keyed by an error tag in a component and a custom hook",
	[presetInstalled(), repositoryHas(RETITLE)],
	function* ({ checks, reportedIn }) {
		yield* checks();

		yield* assertThat(yield* reportedIn(RETITLE.path), (actual) => actual.toEqual([]));
	},
);
