import { chosenTheme, THEME_KEY } from "#client/adapters/themeStorage.ts";

const TRANSPARENT = "rgba(0, 0, 0, 0)";

function colorBrowserBar() {
	const page = getComputedStyle(document.documentElement).backgroundColor;
	const color = page === TRANSPARENT ? getComputedStyle(document.body).backgroundColor : page;
	const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ?? document.createElement("meta");
	bar.name = "theme-color";
	bar.content = color;
	document.head.append(bar);
}

// `@shivaedev/build` puts this into the page's head on its own, so whatever it imports runs in every visitor's page before the first paint.
export function showTheme(): void {
	const phone = matchMedia("(prefers-color-scheme: dark)");
	function show() {
		const theme = chosenTheme();
		document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && phone.matches));
	}
	function turn() {
		show();
		colorBrowserBar();
	}
	show();
	document.addEventListener("DOMContentLoaded", colorBrowserBar);
	phone.addEventListener("change", turn);
	window.addEventListener("storage", ({ key }) => {
		if (key === THEME_KEY) {
			turn();
		}
	});
}
