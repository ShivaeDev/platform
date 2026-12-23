import { otherNames } from "#rules/files/otherNames.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const APP = {
	"package.json": '{ "imports": { "#styles/*": "./src/styles/*" } }',
	"src/base.css": "",
	"src/colors.css": "",
	"src/Dialog.tsx": 'import "#styles/dialog-sheet.css";',
	"src/dialogSheet.test.ts": 'export const sheet = import.meta.resolve("#styles/dialog-sheet.css");',
	"src/Field.tsx": 'import "./form-controls.css";\nimport "./FormLayout.css";',
	"src/Form.tsx": 'import "./form-controls.css";\nimport "./FormLayout.css";',
	"src/FormLayout.css": '// reported: "FormLayout" is a shared stylesheet, so it is named in kebab-case, such as form-controls.css.',
	"src/fonts.css": '// reported: "fonts" is styling for Main.tsx alone, so it is named Main.css.',
	"src/form-controls.css": "",
	"src/ItemPanel.css": "",
	"src/ItemPanel.tsx": 'import "./ItemPanel.css";',
	"src/Main.tsx":
		'import "./base.css";\nimport "./fonts.css";\nimport print from "./print.scss?inline";\nimport "./prose.css";\nimport "#styles/motion.css";\nimport "./tokens.css";\n\nexport const printed = print;',
	"src/OrderPanel.tsx": 'import "./panel-styles.css";',
	"src/panel-styles.css": '// reported: "panel-styles" is styling for OrderPanel.tsx alone, so it is named OrderPanel.css.',
	"src/print.scss": '// reported: "print" is styling for Main.tsx alone, so it is named Main.scss.',
	"src/prose.css": "",
	"src/styles/dialog-sheet.css": '// reported: "dialog-sheet" is styling for Dialog.tsx alone, so it is named Dialog.css.',
	"src/styles/motion.css": "",
	"src/theme.css":
		'@import "tailwindcss" source("./");\n@import "./base.css";\n@import "./colors.css";\n@import url("./prose.css");\n@import "tokens.css";\n@import "#styles/motion.css";\n/* @import "./fonts.css"; */',
	"src/tokens.css": "",
};

ruleStory.it(
	"files/other-names lets a developer find a component's styles under the component's name",
	[repositoryShows(APP)],
	function* ({ check, marked }) {
		yield* check(otherNames);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(APP));
	},
);
