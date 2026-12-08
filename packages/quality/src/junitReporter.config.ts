import { type JUnitOptions, JUnitReporter } from "vitest/node";

// Vitest's command line cannot set reporter options, so `quality ci --coverage` names this module as its JUnit reporter to add each test's file.
export default class JunitFileReporter extends JUnitReporter {
	constructor(options: JUnitOptions = {}) {
		super({ ...options, addFileAttribute: true });
	}
}
