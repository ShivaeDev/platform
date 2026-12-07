import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { themeStorage } from "#client/adapters/themeStorage.ts";
import { applyTheme, savedTheme, type Theme } from "#client/applyTheme.ts";

function unchanging() {
	return () => undefined;
}

// A prerendered page was rendered without the visitor's storage, so the toggle hydrates as the system theme and reads the saved one after.
function useHydrated(): boolean {
	return useSyncExternalStore(
		unchanging,
		() => true,
		() => false,
	);
}

export function ThemeToggle() {
	const id = useId();
	const hydrated = useHydrated();
	const [chosen, setChosen] = useState<Theme>();
	const saved = hydrated ? savedTheme() : "system";
	const theme = chosen ?? saved;
	useEffect(() => {
		if (!hydrated) {
			return;
		}
		applyTheme(theme);
		const preference = matchMedia("(prefers-color-scheme: dark)");
		function changed() {
			applyTheme(theme);
		}
		preference.addEventListener("change", changed);
		return () => preference.removeEventListener("change", changed);
	}, [hydrated, theme]);
	function change(value: string) {
		const next: Theme = value === "light" || value === "dark" ? value : "system";
		themeStorage.write(next);
		setChosen(next);
	}
	return (
		<div className="flex items-center justify-end gap-2 text-sm">
			<label htmlFor={id}>Theme</label>
			<select
				className="bg-background text-foreground rounded-md border px-3 py-2"
				id={id}
				onChange={(event) => change(event.target.value)}
				value={theme}
			>
				<option value="system">System</option>
				<option value="light">Light</option>
				<option value="dark">Dark</option>
			</select>
		</div>
	);
}
