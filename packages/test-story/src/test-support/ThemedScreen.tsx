import { createContext, Suspense, use } from "react";

const ThemeContext = createContext("light");

export function ThemeName() {
	return <ThemeContext.Consumer>{(theme) => <h1>{theme} theme</h1>}</ThemeContext.Consumer>;
}

export function Loaded({ loaded }: { readonly loaded: Promise<string> }) {
	return <p>{use(loaded)}</p>;
}

export function ThemedScreen({ loaded }: { readonly loaded: Promise<string> }) {
	return (
		<ThemeContext value="dark">
			<ThemeName />
			<Suspense fallback={null}>
				<Loaded loaded={loaded} />
			</Suspense>
		</ThemeContext>
	);
}
