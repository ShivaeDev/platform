import { type KeyboardEvent, useState } from "react";

export function InteractionPage() {
	const [focus, setFocus] = useState("Outside");
	const [keys, setKeys] = useState<string[]>([]);
	const [pointer, setPointer] = useState("Away");
	const [hover, setHover] = useState("Away");
	function pressed(direction: string) {
		return (event: KeyboardEvent<HTMLInputElement>) =>
			setKeys((previous) => [...previous, `${direction} ${event.key}${event.ctrlKey ? " with Control" : ""}`]);
	}
	return (
		<main>
			<label>
				Name
				<input name="name" onBlur={() => setFocus("Outside")} onFocus={() => setFocus("Name")} onKeyDown={pressed("down")} onKeyUp={pressed("up")} />
			</label>
			{(
				[
					["Password", "password"],
					["Due date", "date"],
					["Start time", "time"],
				] as const
			).map(([label, type]) => (
				<label key={label}>
					{label}
					<input onBlur={() => setFocus("Outside")} onFocus={() => setFocus(label)} onKeyDown={pressed("down")} onKeyUp={pressed("up")} type={type} />
				</label>
			))}
			<button onMouseEnter={() => setHover("Mouse")} onPointerEnter={(event) => setPointer(event.pointerType)} type="button">
				Help
			</button>
			<output aria-label="Focus">{focus}</output>
			<output aria-label="Keys">{keys.join(", ") || "None"}</output>
			<output aria-label="Pointer">{pointer}</output>
			<output aria-label="Hover">{hover}</output>
			<label>
				Window seat
				<input type="checkbox" />
			</label>
			<select aria-label="Destination" defaultValue="lon">
				<option value="lon">London</option>
				<option label="Paris" value="par">
					Paris, France
				</option>
			</select>
			<select aria-label="Archived destination" disabled>
				<option value="rom">Rome</option>
			</select>
		</main>
	);
}
