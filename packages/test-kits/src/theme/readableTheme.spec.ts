import { expect } from "vitest";
import { appTheme, declares } from "#test/appTheme.ts";

appTheme.it("a theme whose text and focus rings all stand out has no unreadable colors", [], function* ({ unreadableColors }) {
	expect(yield* unreadableColors()).toStrictEqual([]);
});

appTheme.it(
	"text one step too light for its surface is listed with its theme, surface and contrast",
	[declares("card-foreground", "light-dark(#777777, #fafafa)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors()).toStrictEqual(["light: card-foreground on card: 4.48:1 (requires 4.5:1)"]);
	},
);

appTheme.it(
	"red text that drowns in its own red tint is listed, on a notice or badge and on a button under the pointer",
	[declares("destructive", "light-dark(#b91c1c, #f87171)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors()).toStrictEqual([
			"light: destructive on destructive/0.2 over muted: 4.23:1 (requires 4.5:1)",
			"light: destructive on destructive/0.2 over secondary: 4.23:1 (requires 4.5:1)",
			"light: destructive on destructive/0.2 over accent: 4.23:1 (requires 4.5:1)",
			"dark: destructive on destructive/0.3 over background: 4.46:1 (requires 4.5:1)",
			"dark: destructive on destructive/0.3 over card: 3.91:1 (requires 4.5:1)",
			"dark: destructive on destructive/0.3 over popover: 3.91:1 (requires 4.5:1)",
		]);
	},
);

appTheme.it(
	"an app's own text color is checked on every surface and on its own tint",
	[declares("highlight", "light-dark(#166534, #7c7c7c)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors(["highlight"])).toStrictEqual([
			"dark: highlight on highlight/0.1 over muted/0.3: 4.22:1 (requires 4.5:1)",
			"dark: highlight on card: 4.30:1 (requires 4.5:1)",
			"dark: highlight on popover: 4.30:1 (requires 4.5:1)",
			"dark: highlight on muted: 4.30:1 (requires 4.5:1)",
			"dark: highlight on secondary: 4.30:1 (requires 4.5:1)",
			"dark: highlight on accent: 4.30:1 (requires 4.5:1)",
			"dark: highlight on input/0.3: 4.32:1 (requires 4.5:1)",
		]);
	},
);

appTheme.it(
	"white words on a green button are readable also under the pointer, where it gets darker",
	[declares("primary", "light-dark(#0f766e, #fafafa)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors()).toStrictEqual([]);
	},
);

appTheme.it(
	"dark words on a button that gets too dark for them under the pointer are listed",
	[declares("primary", "light-dark(#8f8f8f, #fafafa)"), declares("primary-foreground", "light-dark(#171717, #171717)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors()).toStrictEqual(["light: primary-foreground on primary/0.8 over #000000: 3.75:1 (requires 4.5:1)"]);
	},
);

appTheme.it(
	"a focus ring that fades into the surfaces is listed although the text stays readable",
	[declares("ring", "light-dark(#9a9a9a, #d4d4d4)")],
	function* ({ unreadableColors }) {
		expect(yield* unreadableColors()).toStrictEqual([
			"light: ring on background: 2.81:1 (requires 3:1)",
			"light: ring on card: 2.81:1 (requires 3:1)",
			"light: ring on popover: 2.81:1 (requires 3:1)",
			"light: ring on muted: 2.58:1 (requires 3:1)",
			"light: ring on secondary: 2.58:1 (requires 3:1)",
			"light: ring on accent: 2.58:1 (requires 3:1)",
		]);
	},
);

appTheme.it("a text color that the stylesheet does not declare is refused by its name", [], function* ({ unreadableColors }) {
	expect(yield* unreadableColors(["highlight"])).toBe("The stylesheet declares no --highlight as light-dark(#rrggbb, #rrggbb)");
});
