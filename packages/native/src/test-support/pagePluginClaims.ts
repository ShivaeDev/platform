import { attributes } from "#test/projectText.ts";

// Of the plugins that the page's controller registers, the one that offers this method, with the name by which the page calls it.
function pagePlugin(text: string, controller: string, method: string) {
	const [body = ""] = attributes(text, new RegExp(`class ${controller}: CAPBridgeViewController \\{(?<value>[\\s\\S]*?)\\n\\}`, "gu"));
	const plugins = attributes(body, /registerPluginInstance\((?<value>\w+)\(\)\)/gu).map((name) => {
		const [, plugin = ""] = text.split(new RegExp(`class ${name}: CAPPlugin, CAPBridgedPlugin[^{]*\\{`, "u"));
		return plugin.split("\n}\n")[0] ?? "";
	});
	const plugin = plugins.find((candidate) => candidate.includes(`CAPPluginMethod(name: "${method}"`)) ?? "";
	return { name: attributes(plugin, /let jsName = "(?<value>\w+)"/gu).join(""), plugin };
}

export function safeAreaClaim(text: string, controller: string) {
	const { name, plugin } = pagePlugin(text, controller, "safeArea");
	const answers = /let window = self\.bridge\?\.webView\?\.window[\s\S]*call\.resolve\(\["bottom": window\.safeAreaInsets\.bottom\]\)/u.test(plugin);
	return { of: answers ? "the window" : "nothing", on: name };
}

export function signInClaim(text: string, controller: string) {
	const { name, plugin } = pagePlugin(text, controller, "openSignIn");
	return plugin.includes("@objc func openSignIn(") ? name : "no plugin";
}

// Which views the method of that plugin gives the page's theme, and whether the page itself keeps the phone's.
export function tabBarThemeClaim(text: string, controller: string) {
	const { name, plugin } = pagePlugin(text, controller, "tabBarTheme");
	const [method = ""] = attributes(plugin, /@objc func tabBarTheme\(_ call: CAPPluginCall\) \{(?<value>[\s\S]*?)\n {4}\}\n/gu);
	const named = /call\.getBool\("dark", false\) \? \.dark : \.light/u.test(method);
	const views = [
		[/Self\.controllerView\(of: bar\)\?\.overrideUserInterfaceStyle = style/u, "the bar's controller"],
		[/page\.scrollView\.overrideUserInterfaceStyle = style/u, "the page's scroll view"],
	] as const;
	const keepsPhone =
		/page\.overrideUserInterfaceStyle = window\.traitCollection\.userInterfaceStyle/u.test(plugin)
		&& /window\.registerForTraitChanges\(\[UITraitUserInterfaceStyle\.self\]\)[^}]*page\.overrideUserInterfaceStyle = window\.traitCollection\.userInterfaceStyle/u.test(
			plugin,
		);
	return {
		on: name,
		page: keepsPhone ? "the phone's theme" : "another theme",
		themed: named ? views.filter(([pattern]) => pattern.test(method)).map(([, view]) => view) : [],
	};
}

export function tabPlacementClaim(text: string, controller: string) {
	const [body = ""] = attributes(text, new RegExp(`class ${controller}: CAPBridgeViewController \\{(?<value>[\\s\\S]*?)\\n\\}`, "gu"));
	const asksBar = /override var childForPreferredVerticalBarBehavior: UIViewController\? \{\s*children\.first \{ \$0 is UITabBarController \}/u.test(
		body,
	);
	return asksBar ? "the tab bar's controller" : "the page's controller";
}
