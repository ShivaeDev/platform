import { useId } from "react";
import { useTheme } from "@shivaedev/react/client/useTheme.ts";
import { NativeSelect, NativeSelectOption } from "#client/ui/native-select.tsx";

export function ThemeToggle() {
	const id = useId();
	const { choose, theme } = useTheme();
	return (
		<div className="flex items-center justify-end gap-2 text-sm">
			<label htmlFor={id}>Theme</label>
			<NativeSelect id={id} onChange={({ target: { value } }) => choose(value === "light" || value === "dark" ? value : "system")} value={theme}>
				<NativeSelectOption value="system">System</NativeSelectOption>
				<NativeSelectOption value="light">Light</NativeSelectOption>
				<NativeSelectOption value="dark">Dark</NativeSelectOption>
			</NativeSelect>
		</div>
	);
}
