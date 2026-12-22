import { useAtom, useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useDirty, useField, useSubmit } from "#react.ts";
import type { Form } from "#shape.ts";
import type { Order, TypedOrder } from "#test/order/Order.ts";
import { SaveFailed } from "#test/order/server.ts";
import { useFieldAt } from "#useFieldAt.ts";

export type OrderForm = Form<typeof Order.fields, unknown, SaveFailed, never>;

function Message({ about, text }: { readonly about: string; readonly text: string | undefined }) {
	if (text === undefined) {
		return null;
	}
	return <p role="alert">{`${about}: ${text}`}</p>;
}

function Unsaved({ order }: { readonly order: OrderForm }) {
	if (!useDirty(order)) {
		return null;
	}
	return <p>Unsaved changes</p>;
}

interface TextFieldProps {
	readonly field: {
		readonly error: string | undefined;
		readonly onBlur: () => void;
		readonly onChange: (value: string) => void;
		readonly value: string | undefined;
	};
	readonly label: string;
}

function TextField({ field, label }: TextFieldProps) {
	return (
		<>
			<label>
				{label}
				<input onBlur={field.onBlur} onChange={(event) => field.onChange(event.target.value)} value={field.value ?? ""} />
			</label>
			<Message about={label} text={field.error} />
		</>
	);
}

// Two parts may carry the same id here, and React needs a key for each.
function places(parts: TypedOrder["parts"]) {
	return parts.map(({ id }, index) => ({
		index,
		key: parts.findIndex((part) => part.id === id) === index && id !== undefined ? id : `place ${index}`,
	}));
}

function Part({ index, order }: { readonly index: number; readonly order: OrderForm }) {
	const { onChange, value: parts } = useField(order, "parts");
	const others = parts.filter((_, place) => place !== index);
	return (
		<li>
			<TextField field={useFieldAt(order, ["parts", index, "text"])} label={`Part ${index + 1}`} />
			<button onClick={() => onChange([...parts.slice(index, index + 1), ...others])} type="button">
				Move part {index + 1} to the top
			</button>
			<button onClick={() => onChange(others)} type="button">
				Remove part {index + 1}
			</button>
		</li>
	);
}

function Parts({ order }: { readonly order: OrderForm }) {
	const { error, onChange, value: parts } = useField(order, "parts");
	return (
		<fieldset>
			<legend>Parts</legend>
			<Message about="Parts" text={error} />
			<ol>
				{places(parts).map(({ index, key }) => (
					<Part index={index} key={key} order={order} />
				))}
			</ol>
			<button onClick={() => onChange([{ id: `new-${parts.length}`, text: "" }, ...parts])} type="button">
				Add a part at the top
			</button>
		</fieldset>
	);
}

function Actions({ order }: { readonly order: OrderForm }) {
	const { result, run: handleSave } = useSubmit(order);
	const [checked, check] = useAtom(order.validate);
	const failure = Option.getOrUndefined(AsyncResult.error(result));
	const answer = AsyncResult.isSuccess(checked) ? checked.value.decoded : Option.getOrUndefined(AsyncResult.error(checked));
	function handleCheck() {
		check();
	}
	function handleDiscard() {
		order.revert();
	}
	return (
		<>
			<Message about="Save" text={failure instanceof SaveFailed ? failure.message : undefined} />
			<button onClick={handleSave} type="button">
				Save
			</button>
			<button onClick={handleCheck} type="button">
				Check
			</button>
			<button onClick={handleDiscard} type="button">
				Discard
			</button>
			<Unsaved order={order} />
			<output>{JSON.stringify(answer)}</output>
		</>
	);
}

export function Screen({ order }: { readonly order: OrderForm }) {
	return (
		<main>
			<Message about="Order" text={useAtomValue(order.errorAt([]))} />
			<TextField field={useField(order, "name")} label="Name" />
			<TextField field={useFieldAt(order, ["boxes", "least"])} label="At least" />
			<TextField field={useFieldAt(order, ["boxes", "most"])} label="At most" />
			<TextField field={useField(order, "note")} label="Note" />
			<Parts order={order} />
			<TextField field={useField(order, "currentPassword")} label="Current password" />
			<TextField field={useField(order, "password")} label="Password" />
			<TextField field={useField(order, "again")} label="Password again" />
			<Actions order={order} />
		</main>
	);
}
