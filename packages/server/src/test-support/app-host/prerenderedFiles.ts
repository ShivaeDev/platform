import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { staticAssets } from "#test/app-host/fixture.ts";
import { io } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";

// What `vite build` writes for an app with a marketing home and an about page: the shell, and each page under prerendered/.
export const prerenderedFiles = host.trait("configured", "the build prerendered a marketing home and an about page beside the app shell", (state) =>
	io(async () => {
		const files = await staticAssets();
		state.cleanup.push(files.close);
		await mkdir(join(files.path, "prerendered"));
		await writeFile(join(files.path, "prerendered", "index.html"), "<main>Welcome to Tally</main>");
		await writeFile(join(files.path, "prerendered", "about.html"), "<main>About Tally</main>");
		await writeFile(
			join(files.path, "prerendered", "manifest.json"),
			JSON.stringify({
				pages: [
					{ file: "index.html", path: "/" },
					{ file: "about.html", path: "/about" },
				],
			}),
		);
		state.assets = { root: files.path, spa: true };
	}),
);
