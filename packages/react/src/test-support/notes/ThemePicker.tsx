import type { Theme } from "@shivaedev/client/adapters/themeStorage.ts";
import { useTheme } from "#client/useTheme.ts";

const THEMES: readonly Theme[] = ["system", "light", "dark"];

export function ThemePicker() {
	const { choose, theme } = useTheme();
	return (
		<label>
			Theme
			<select onChange={({ target }) => choose(THEMES[target.selectedIndex] ?? "system")} value={theme}>
				{THEMES.map((each) => (
					<option key={each}>{each}</option>
				))}
			</select>
		</label>
	);
}
