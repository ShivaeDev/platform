import { type ComponentProps, useId } from "react";
import { Input } from "#client/ui/input.tsx";

interface TextFieldProps extends Pick<ComponentProps<"input">, "autoComplete" | "placeholder" | "required" | "type"> {
	readonly field: {
		readonly error: string | undefined;
		readonly onBlur: () => void;
		readonly onChange: (value: string) => void;
		readonly value: string;
	};
	readonly label: string;
}

export function TextField({ field, label, ...input }: TextFieldProps) {
	const id = useId();
	const errorId = `${id}-error`;
	return (
		<div className="w-full space-y-2">
			<label className="block text-sm font-medium" htmlFor={id}>
				{label}
			</label>
			<Input
				{...input}
				aria-describedby={field.error ? errorId : undefined}
				aria-invalid={Boolean(field.error)}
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
	if (!error) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" id={id} role="alert">
			{error}
		</p>
	);
}
