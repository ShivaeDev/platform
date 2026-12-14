import { attributes } from "#test/projectText.ts";

// Which plugin the page's controller registers under which name, and whose safe area its method says.
export function safeAreaClaim(text: string, controller: string) {
	const registers = new RegExp(`class ${controller}: CAPBridgeViewController \\{[^}]*registerPluginInstance\\((?<value>\\w+)\\(\\)\\)`, "gu");
	const [, plugin = ""] = text.split(`class ${attributes(text, registers).join("")}: CAPPlugin, CAPBridgedPlugin {`);
	const answers =
		plugin.includes('CAPPluginMethod(name: "safeArea"')
		&& /let window = self\.bridge\?\.webView\?\.window[\s\S]*call\.resolve\(\["bottom": window\.safeAreaInsets\.bottom\]\)/u.test(plugin);
	return { of: answers ? "the window" : "nothing", on: attributes(plugin, /let jsName = "(?<value>\w+)"/gu).join("") };
}
