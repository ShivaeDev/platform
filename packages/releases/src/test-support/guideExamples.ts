import { FileSystem } from "effect";
import { manifestText, write } from "#test/fixture.ts";
import { workspace } from "#test/workspace.ts";

const guides = ["../../../../docs/releases.md", "../../README.md"].map((file) => new URL(file, import.meta.url));

export const guideExamples = workspace.trait(
	"pending",
	"every changeset example of the release guide and the README is pending in a workspace with the packages it names",
	function* ({ root }) {
		const fs = yield* FileSystem.FileSystem;
		for (const guide of guides) {
			for (const [index, match] of [...(yield* fs.readFileString(guide.pathname)).matchAll(/```markdown\n(?<text>[\s\S]*?)\n```/gu)].entries()) {
				const text = match.groups?.text ?? "";
				yield* write(root, `.changeset/${guide.pathname.split("/").at(-1)?.replace(".md", "")}-${index + 1}.md`, `${text}\n`);
				for (const [, name] of text.matchAll(/^"(?<name>[^"]+)": /gmu)) {
					yield* write(root, `packages/${name?.replace("/", "-")}/package.json`, manifestText({ name, version: "0.0.0" }));
				}
			}
		}
	},
);
