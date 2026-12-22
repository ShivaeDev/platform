import { Effect } from "effect";
import { expect, it } from "vitest";
import { unreadableColors } from "#theme/unreadableColors.ts";

const readable = {
	accent: "light-dark(#f5f5f5, #171717)",
	"accent-foreground": "light-dark(#171717, #fafafa)",
	background: "light-dark(#ffffff, #0a0a0a)",
	card: "light-dark(#ffffff, #171717)",
	"card-foreground": "light-dark(#0a0a0a, #fafafa)",
	destructive: "light-dark(#b91c1c, #ed4242)",
	foreground: "light-dark(#0a0a0a, #fafafa)",
	input: "light-dark(#d4d4d4, #333333)",
	muted: "light-dark(#f5f5f5, #171717)",
	"muted-foreground": "light-dark(#666666, #b3b3b3)",
	popover: "light-dark(#ffffff, #171717)",
	"popover-foreground": "light-dark(#0a0a0a, #fafafa)",
	primary: "light-dark(#171717, #fafafa)",
	"primary-foreground": "light-dark(#fafafa, #171717)",
	ring: "light-dark(#171717, #d4d4d4)",
	secondary: "light-dark(#f5f5f5, #171717)",
	"secondary-foreground": "light-dark(#171717, #fafafa)",
};

function stylesheet(changed: Readonly<Record<string, string>> = {}) {
	return Object.entries({ ...readable, ...changed })
		.map(([name, value]) => `--${name}: ${value};`)
		.join("\n");
}

it("a theme whose text and focus rings all stand out has no unreadable colors", () => {
	expect(Effect.runSync(unreadableColors(stylesheet()))).toStrictEqual([]);
});

it("text one step too light for its surface is listed with its theme, surface and contrast", () => {
	expect(Effect.runSync(unreadableColors(stylesheet({ "card-foreground": "light-dark(#777777, #fafafa)" })))).toStrictEqual([
		"light: card-foreground on card: 4.48:1 (requires 4.5:1)",
	]);
});

it("an app's own text color is checked on every surface and on its own tint", () => {
	expect(Effect.runSync(unreadableColors(stylesheet({ highlight: "light-dark(#166534, #7c7c7c)" }), ["highlight"]))).toStrictEqual([
		"dark: highlight on highlight/0.1 over muted/0.3: 4.22:1 (requires 4.5:1)",
		"dark: highlight on card: 4.30:1 (requires 4.5:1)",
		"dark: highlight on popover: 4.30:1 (requires 4.5:1)",
		"dark: highlight on muted: 4.30:1 (requires 4.5:1)",
		"dark: highlight on secondary: 4.30:1 (requires 4.5:1)",
		"dark: highlight on accent: 4.30:1 (requires 4.5:1)",
		"dark: highlight on input/0.3: 4.32:1 (requires 4.5:1)",
	]);
});

it("a focus ring that fades into the surfaces is listed although the text stays readable", () => {
	expect(Effect.runSync(unreadableColors(stylesheet({ ring: "light-dark(#3a3a3a, #d4d4d4)" })))).toStrictEqual([
		"light: ring/0.5 on background: 2.73:1 (requires 3:1)",
		"light: ring/0.5 on card: 2.73:1 (requires 3:1)",
		"light: ring/0.5 on popover: 2.73:1 (requires 3:1)",
		"light: ring/0.5 on muted: 2.66:1 (requires 3:1)",
		"light: ring/0.5 on secondary: 2.66:1 (requires 3:1)",
		"light: ring/0.5 on accent: 2.66:1 (requires 3:1)",
		"light: ring/0.5 on input/0.3: 2.64:1 (requires 3:1)",
	]);
});

it("a text color that the stylesheet does not declare is refused by its name", () => {
	expect(Effect.runSync(Effect.flip(unreadableColors(stylesheet(), ["highlight"]))).message).toBe(
		"The stylesheet declares no --highlight as light-dark(#rrggbb, #rrggbb)",
	);
});
