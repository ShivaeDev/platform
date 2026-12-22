import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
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

export const appTheme = storyKit({
	create: () => ({ colors: new Map(Object.entries(readable)) }),
	name: "app theme",
	stages: ["colors"],
	verbs: ({ colors }) => ({
		unreadableColors: (accents: readonly string[] = []) => {
			const css = Array.from(colors, ([name, value]) => `--${name}: ${value};`).join("\n");
			return unreadableColors(css, accents).pipe(Effect.catchTag("MissingThemeColor", ({ message }) => Effect.succeed(message)));
		},
	}),
});

export function declares(name: string, value: string) {
	return appTheme.trait("colors", `the stylesheet declares --${name} as ${value}`, ({ colors }) => {
		colors.set(name, value);
	});
}
