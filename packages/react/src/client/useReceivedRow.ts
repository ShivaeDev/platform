import { Option } from "effect";
import { useEffect } from "react";
import type { Encoded, Fields, Form } from "@shivaedev/form/shape.ts";

export function useReceivedRow(
	form: Form<Fields, unknown, unknown, unknown> | undefined,
	values: ((row: unknown) => Encoded<Fields>) | undefined,
	row: Option.Option<unknown>,
): void {
	const received = Option.getOrUndefined(row);
	useEffect(() => {
		if (form && values && received !== undefined) {
			form.receive(values(received));
		}
	}, [form, values, received]);
}
