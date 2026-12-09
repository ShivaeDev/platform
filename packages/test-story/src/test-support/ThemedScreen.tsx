import { createContext } from "react";

const ThemeContext = createContext("light");

export function ThemedScreen() {
	return (
		<ThemeContext value="dark">
			<ThemeContext.Consumer>{(theme) => <h1>{theme} theme</h1>}</ThemeContext.Consumer>
		</ThemeContext>
	);
}
