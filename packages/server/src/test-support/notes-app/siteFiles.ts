import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import { showsLastLook } from "@shivaedev/contract/adapters/lastLook.ts";

// The page as Vite writes it, with a script of its own before the one that starts the app.
const INDEX = `the app<script>theme()</script><script type="module" crossorigin src="/assets/app-a1b2c3d4.js"></script>`;
function appPage(origin: string) {
	return `<head>${INDEX}<meta content="Notes" property="og:title"/><meta content="${origin}/share.png" property="og:image"/></head><body><div id="root"></div></body>`;
}
export const APP_PAGE = appPage("https://www.notes.example");
const START =
	'<link rel="preload" as="fetch" crossorigin="use-credentials" href="/api/auth/get-session"/><script>globalThis[Symbol.for("@shivaedev/contract/EarlySocket")]=new WebSocket("/rpc")</script>';
const STARTED_PAGE = APP_PAGE.replace("<head>", `<head>${START}`);
export function pageOf(person: string) {
	return STARTED_PAGE.replace("</body>", `<script>${showsLastLook(person)}</script></body>`);
}

export const NOTE_PAGE = APP_PAGE.replace(
	"</head>",
	'<link rel="modulepreload" fetchpriority="low" crossorigin href="/assets/NotePage-a1b2c3d4.js"></head>',
);

const TERMS = "Be kind to the notes. ".repeat(100);

const FILES = {
	".well-known/apple-app-site-association": '{"applinks":{"details":[]}}',
	"assets/app-a1b2c3d4.js": "console.log('notes')",
	"assets/app-a1b2c3d4.js.br": "the script, packed",
	"assets/app-a1b2c3d4.js.map": JSON.stringify({
		mappings: "MAEI",
		names: [],
		sources: ["../../src/client/NoteCard.tsx"],
		version: 3,
	}),
	"assets/app-DiwrgTda.css": "main { color: red }",
	"assets/theme-switcher.js": "console.log('theme')",
	"icon-maskable-192.png": "the icon on the home screen",
	"index.html": INDEX,
	// The `prerendered` files are what `vite build` adds for an app with a marketing home, an about page and an invitation.
	"prerendered.json": JSON.stringify({ paths: ["/", "/about"] }),
	"prerendered/about.html": "about the notes at %PUBLIC_ORIGIN%/about",
	"prerendered/app.html": appPage("%PUBLIC_ORIGIN%"),
	"prerendered/assets/share-a1b2c3d4e5f6.png": "the picture of the about page",
	"prerendered/index.html": "welcome to the notes",
	"prerendered/join/$code.html": "sign up, you are invited",
	"prerendered/manifest.json": JSON.stringify({
		origin: "%PUBLIC_ORIGIN%",
		pages: [
			{ file: "app.html", kind: "app", path: "*" },
			{ file: "app.html", kind: "app", path: "/attic/:boxId", scripts: ["/assets/NotePage-a1b2c3d4.js"] },
			{ file: "index.html", kind: "marketing", path: "/" },
			{ file: "about.html", kind: "marketing", path: "/about" },
			{ file: "join/$code.html", kind: "invitation", path: "/join/$code" },
			{ file: "reset-password.html", kind: "signedOut", path: "/reset-password" },
			{ file: "terms.html", kind: "marketing", path: "/terms" },
			{ file: "sitemap.xml", kind: "marketing", path: "/sitemap.xml" },
		],
	}),
	"prerendered/reset-password.html": "this link has expired",
	"prerendered/sitemap.xml": "<loc>%PUBLIC_ORIGIN%/about</loc>",
	"prerendered/terms.html": TERMS,
	"release-a1b2c3d4.html": "the release notes",
	"service-worker.js": "self.addEventListener('fetch', () => {})",
};

export const siteFiles = Effect.gen(function* () {
	const root = yield* Effect.acquireRelease(
		Effect.promise(() => mkdtemp(join(tmpdir(), "notes-site-"))),
		(path) => Effect.promise(() => rm(path, { force: true, recursive: true })),
	);
	yield* Effect.promise(async () => {
		for (const [name, content] of Object.entries(FILES)) {
			const file = join(root, name);
			await mkdir(dirname(file), { recursive: true });
			await writeFile(file, content);
		}
	});
	return root;
});
