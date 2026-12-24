import { Option } from "effect";
import { type ActionState, useAction } from "@shivaedev/react/client/resultState.ts";
import { copyText } from "#client/adapters/copyText.ts";
import { pageLook } from "#client/pageLook.ts";

export function CopiedAddress({ address }: { readonly address: string }) {
	const copy = useAction(copyText);
	return (
		<div style={{ display: "grid", gap: "0.5rem" }}>
			<div style={{ alignItems: "center", display: "flex", gap: "0.75rem" }}>
				<code style={{ flex: 1, minWidth: 0, userSelect: "all" }}>{address}</code>
				<button onClick={() => copy.dispatch(address)} style={pageLook.button} type="button">
					Copy
				</button>
			</div>
			<Outcome copy={copy} />
		</div>
	);
}

function Outcome({ copy }: { readonly copy: ActionState<string, void, unknown> }) {
	if (Option.isSome(copy.cause)) {
		return (
			<p role="alert" style={{ margin: 0 }}>
				That did not work. Select the address and copy it.
			</p>
		);
	}
	if (Option.isSome(copy.data)) {
		return (
			<p role="status" style={{ ...pageLook.muted, margin: 0 }}>
				Copied.
			</p>
		);
	}
	return null;
}
