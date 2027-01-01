import type { Html } from "effect/ui/html";
import { INK } from "#client/ink.ts";

const MOTES = 44;
const INKS = Object.values(INK);

// Chalk dust that flies off the ring when a flower opens.
export function dust<M>(h: Html.H<M>) {
	return h.g.children(
		Array.from({ length: MOTES }, (_, index) => {
			const way = index * 2.4;
			const [x, y] = [Math.cos(way) * 88, Math.sin(way) * 88];
			const far = 1.2 + ((index * 37) % 80) / 100;
			return h.circle
				.key(`${index}`)
				.class("mote")
				.attrs({ fill: INKS[index % INKS.length] ?? INK.white, r: `${2.5 + (index % 4) * 1.1}` })
				.style({ "--ends": `${x * far}px, ${y * far + 50}px`, "--from": `${x * 0.6}px, ${y * 0.6}px`, "--to": `${x * far}px, ${y * far}px` });
		}),
	);
}
