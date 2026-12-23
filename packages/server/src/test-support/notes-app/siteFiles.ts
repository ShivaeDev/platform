import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Effect } from "effect";

// The page as Vite writes it, with a script of its own before the one that starts the app.
export const APP_PAGE = `the app<script>theme()</script><script type="module" crossorigin src="/assets/app-a1b2c3d4.js"></script>`;

const ALWAYS = {
	".well-known/apple-app-site-association": '{"applinks":{"details":[]}}',
	"assets/app-a1b2c3d4.js": "console.log('notes')",
	"assets/app-DiwrgTda.css": "main { color: red }",
	"assets/theme-switcher.js": "console.log('theme')",
	"icon-maskable-192.png": "the icon on the home screen",
	"index.html": APP_PAGE,
	"release-a1b2c3d4.html": "the release notes",
	"service-worker.js": "self.addEventListener('fetch', () => {})",
	"shell.page": "the app in its own shell",
};

// What `vite build` adds for an app with a marketing home and an about page.
const PRERENDERED = {
	"prerendered.json": JSON.stringify({ paths: ["/", "/about"] }),
	"prerendered/about.html": "about the notes",
	"prerendered/index.html": "welcome to the notes",
	"prerendered/manifest.json": JSON.stringify({
		pages: [
			{ file: "index.html", path: "/" },
			{ file: "about.html", path: "/about" },
		],
	}),
};

export const siteFiles = Effect.fnUntraced(function* (prerenders: boolean) {
	const root = yield* Effect.acquireRelease(
		Effect.promise(() => mkdtemp(join(tmpdir(), "notes-site-"))),
		(path) => Effect.promise(() => rm(path, { force: true, recursive: true })),
	);
	yield* Effect.promise(async () => {
		for (const [name, content] of Object.entries({ ...ALWAYS, ...(prerenders ? PRERENDERED : {}) })) {
			const file = join(root, name);
			await mkdir(dirname(file), { recursive: true });
			await writeFile(file, content);
		}
	});
	return root;
});
// Measured: the files of #3351.
