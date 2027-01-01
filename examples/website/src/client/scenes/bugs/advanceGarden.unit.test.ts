import { expect, it } from "vitest";
import { addBugWave, fastForwardGarden, INITIAL_GARDEN, sendTrap } from "#client/scenes/bugs/advanceGarden.ts";

// The garden is the animated scene in which bugs eat a flower until a flytrap plant eats them. All times are in seconds.
it("the trap eats every bug, heals the flower and teaches the agent a fix", () => {
	const garden = fastForwardGarden(sendTrap(INITIAL_GARDEN), 4);
	expect(garden).toMatchObject({ bugs: [], fixNoteCount: 1 });
	expect(garden.health).toBeGreaterThan(0.95);
});

it("each wave has three bugs more than the last one, and the trap eats them all", () => {
	const firstWave = addBugWave(fastForwardGarden(sendTrap(INITIAL_GARDEN), 4));
	const secondWave = addBugWave(fastForwardGarden(firstWave, 5));
	expect([firstWave.waveBugsLeft, secondWave.waveBugsLeft]).toStrictEqual([3, 6]);
	expect(fastForwardGarden(secondWave, 9)).toMatchObject({ bugs: [], waveBugsLeft: 0 });
});
