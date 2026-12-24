import { type ComponentProps, useId } from "react";

interface SheetFieldProps extends Pick<ComponentProps<"input">, "autoComplete" | "type"> {
	readonly field: {
		readonly error: string | undefined;
		readonly onBlur: () => void;
		readonly onChange: (value: string) => void;
		readonly value: string;
	};
	readonly label: string;
}

export function SheetField({ field, label, ...input }: SheetFieldProps) {
	const id = useId();
	const errorId = `${id}-error`;
	return (
		<div className="grid gap-2">
			<label className="text-sm font-medium" htmlFor={id}>
				{label}
			</label>
			<input
				{...input}
				aria-describedby={field.error === undefined ? undefined : errorId}
				aria-invalid={field.error !== undefined}
				className="border-input bg-background aria-invalid:border-destructive min-h-11 w-full min-w-0 rounded-md border px-3 text-base"
				id={id}
				onBlur={field.onBlur}
				onChange={(event) => field.onChange(event.target.value)}
				value={field.value}
			/>
			<FieldError error={field.error} id={errorId} />
		</div>
	);
}

function FieldError({ error, id }: { readonly error: string | undefined; readonly id: string }) {
	if (error === undefined) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" id={id} role="alert">
			{error}
		</p>
	);
}
