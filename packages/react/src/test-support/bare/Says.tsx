import type { ErrorComponentProps } from "@tanstack/react-router";

export function Says({ error }: ErrorComponentProps) {
	return <p role="alert">{String(error)}</p>;
}
