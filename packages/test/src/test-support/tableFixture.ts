import { it } from "#it.ts";
import { note, releasedOnClose } from "#test/lifecycleLog.ts";

for (const clock of ["effect", "live"] as const) {
	it[clock].each(["alpha", "beta"])(`it.${clock} case %s`, function* (item) {
		yield* releasedOnClose(`it.${clock}'s ${item}`);
		yield* note(`it.${clock} received ${item}`);
	});
}
