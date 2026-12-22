import { useId } from "react";

interface TextFieldProps {
	readonly error: string | undefined;
	readonly label: string;
	readonly onBlur: () => void;
	readonly onChange: (value: string) => void;
	readonly value: string;
}

function FieldError({ error, id }: { readonly error: string | undefined; readonly id: string }) {
	if (error === undefined) {
		return null;
	}
	return (
		<span id={id} role="alert">
			{error}
		</span>
	);
}

export function TextField({ error, label, onBlur, onChange, value }: TextFieldProps) {
	const id = useId();
	return (
		<p>
			<label htmlFor={id}>{label}</label>
			<input
				aria-describedby={error === undefined ? undefined : `${id}-error`}
				aria-invalid={error !== undefined}
				id={id}
				onBlur={onBlur}
				onChange={(event) => onChange(event.target.value)}
				value={value}
			/>
			<FieldError error={error} id={`${id}-error`} />
		</p>
	);
}
