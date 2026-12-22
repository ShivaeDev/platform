import { useAtomMount, useAtomValue } from "@effect/atom-react";
import { useMemo } from "react";
import type { FieldPath, ValueAt } from "#fieldPath.ts";
import { type InputValue, inputBinding } from "#redactedInput.ts";
import type { Encoded, Fields, Form, Name, Path } from "#shape.ts";
import { useRefValue } from "#useRefValue.ts";

export function useFieldAt<TFields extends Fields, A, E, TRuntimeError, const TPath extends Path<Name<TFields>> & FieldPath<Encoded<TFields>>>(
	form: Form<TFields, A, E, TRuntimeError>,
	path: TPath,
) {
	useAtomMount(form.dirty);
	const binding = useMemo(() => inputBinding<ValueAt<Encoded<TFields>, TPath>>(form.schema, path), [form, path]);
	const value = binding.toInput(useRefValue(form.fieldAt(path)));
	const error = useAtomValue(form.errorAt(path));
	return {
		error,
		name: path.join("."),
		onBlur: () => form.blur(path[0]),
		onChange: (next: InputValue<ValueAt<Encoded<TFields>, TPath>>) => form.changeAt(path, binding.fromInput(next)),
		value,
	};
}
