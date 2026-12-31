import { Option } from "effect";
import { useCopy } from "@shivaedev/react/client/useCopy.ts";
import { pageLook } from "#client/pageLook.ts";

export function CopiedText({ text }: { readonly text: string }) {
	const copy = useCopy();
	return (
		<div style={{ display: "grid", gap: "0.5rem" }}>
			<div style={{ alignItems: "center", display: "flex", gap: "0.75rem" }}>
				<code style={{ flex: 1, minWidth: 0, userSelect: "all" }}>{text}</code>
				<button onClick={() => copy.dispatch(text)} style={pageLook.button} type="button">
					Copy
				</button>
			</div>
			<Copied when={Option.isSome(copy.data) && Option.isNone(copy.cause)} />
		</div>
	);
}

function Copied({ when }: { readonly when: boolean }) {
	if (!when) {
		return null;
	}
	return (
		<p role="status" style={{ ...pageLook.muted, margin: 0 }}>
			Copied.
		</p>
	);
}
