import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";

const PARTICLE_COUNT = 44;
const ANGLE_BETWEEN_PARTICLES = 2.4;
const FALL_DISTANCE = 50;
const COLOURS = Object.values(CHALK_COLOURS);

function cssTranslate(x: number, y: number) {
	return `${x}px, ${y}px`;
}

// The chalk dust that bursts out of the ring when the visitor's flower opens, and then falls. CSS animates each particle from `--burst-start` to
// `--burst-end` to `--fall-end`. The distances only look random: they follow from the index, so that every render gives the same dust.
export function chalkDust<M>(h: Html.H<M>, ringRadius: number) {
	return h.g.children(
		Array.from({ length: PARTICLE_COUNT }, (_, index) => {
			const angle = index * ANGLE_BETWEEN_PARTICLES;
			const [x, y] = [Math.cos(angle) * ringRadius, Math.sin(angle) * ringRadius];
			const burstScale = 1.2 + ((index * 37) % 80) / 100;
			return h.circle
				.key(`${index}`)
				.class("dust-particle")
				.attrs({ fill: COLOURS[index % COLOURS.length] ?? CHALK_COLOURS.white, r: `${2.5 + (index % 4) * 1.1}` })
				.style({
					"--burst-end": cssTranslate(x * burstScale, y * burstScale),
					"--burst-start": cssTranslate(x * 0.6, y * 0.6),
					"--fall-end": cssTranslate(x * burstScale, y * burstScale + FALL_DISTANCE),
				});
		}),
	);
}
