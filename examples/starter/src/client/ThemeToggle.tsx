import { useId } from "react";
import { useTheme } from "@shivaedev/react/client/useTheme.ts";

export function ThemeToggle() {
	const id = useId();
	const { choose, theme } = useTheme();
	return (
		<div className="flex items-center justify-end gap-2 text-sm">
			<label htmlFor={id}>Theme</label>
			<select
				className="bg-background text-foreground rounded-md border px-3 py-2"
				id={id}
				onChange={({ target: { value } }) => choose(value === "light" || value === "dark" ? value : "system")}
				value={theme}
			>
				<option value="system">System</option>
				<option value="light">Light</option>
				<option value="dark">Dark</option>
			</select>
		</div>
	);
}
