/* @jsxImportSource #jsx */
import type { View } from "effect/ui";
import type { Ui } from "#effectui/jsx/runtime.ts";
import { INPUT } from "#effectui/ui.ts";

export function TextField<M, N extends string>({
	field,
	form,
	label,
	placeholder,
	ui,
}: {
	readonly field: N;
	readonly form: {
		readonly error: (field: N) => string | undefined;
		readonly input: View.Part<"input", [field: N], never>;
		readonly label: View.Part<"label", [field: N], never>;
	};
	readonly label: string;
	readonly placeholder?: string;
	readonly ui: Ui<M>;
}) {
	const error = form.error(field);
	return (
		<ui.div class="w-full space-y-2">
			<ui.label class="block text-sm font-medium" part={(label) => form.label(label, field)}>
				{label}
			</ui.label>
			<ui.input class={INPUT} part={(input) => form.input(input, field)} placeholder={placeholder} />
			{error && (
				<ui.p class="text-destructive text-sm" role="alert">
					{error}
				</ui.p>
			)}
		</ui.div>
	);
}
