import { NATIVE_PAGE } from "#nativePage.ts";
import { noReleaseReason } from "#projects/noReleaseReason.ts";
import type { ProjectPart } from "#projects/Part.ts";

// The view controller of the page, in the place of Capacitor's CapacitorView. WebKit draws the page's color behind the status bar and the keyboard by itself, but
// not once an app has set a color there, and Capacitor sets the launch screen's. The WebView itself keeps that color until the page draws.
// Only the window knows the phone's own safe area, because iOS adds a tab bar to that of every view inside it. From iOS 26 on a tab bar's glass
// takes the phone's theme and the plugin offers no other, so the page names its own.
export function pageViewController(parts: readonly ProjectPart[]): string {
	const reason = noReleaseReason(parts);
	const plugins = ["NativePage", ...parts.flatMap(({ ios }) => ios?.pagePlugins ?? [])];
	const refusal = reason === undefined ? "" : `\n#if !DEBUG\n#error("${reason}")\n#endif\n`;
	return `import AuthenticationServices
import Capacitor
import UIKit
${refusal}
class PageViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.scrollView.backgroundColor = nil
${plugins.map((name) => `        bridge?.registerPluginInstance(${name}())`).join("\n")}
    }
${parts.map(({ ios }) => ios?.pageController ?? "").join("")}}

@objc(NativePage)
class NativePage: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    let identifier = "NativePage"
    let jsName = "${NATIVE_PAGE}"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "openSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "safeArea", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tabBarTheme", returnType: CAPPluginReturnPromise)
    ]

    private var signIn: ASWebAuthenticationSession?

    @objc func openSignIn(_ call: CAPPluginCall) {
        guard let url = call.getString("url").flatMap({ URL(string: $0) }), let scheme = call.getString("scheme") else {
            call.reject("The sign-in page has no address")
            return
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { link, _ in
                self.signIn = nil
                call.resolve(link.map { ["link": $0.absoluteString] } ?? [:])
            }
            session.presentationContextProvider = self
            self.signIn = session
            session.start()
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.webView?.window ?? ASPresentationAnchor()
    }

    @objc func safeArea(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let window = self.bridge?.webView?.window else {
                call.reject("The page is in no window")
                return
            }
            call.resolve(["bottom": window.safeAreaInsets.bottom])
        }
    }

    @objc func tabBarTheme(_ call: CAPPluginCall) {
        let style: UIUserInterfaceStyle = call.getBool("dark", false) ? .dark : .light
        DispatchQueue.main.async {
            guard let page = self.bridge?.webView, let window = page.window else {
                call.reject("The page is in no window")
                return
            }
            if #available(iOS 26.0, *) {
                for bar in Self.tabBars(in: window) {
                    Self.controllerView(of: bar)?.overrideUserInterfaceStyle = style
                }
                page.scrollView.overrideUserInterfaceStyle = style
                self.keepPhoneTheme(of: page, in: window)
            }
            call.resolve()
        }
    }

    private var keepsPhoneTheme = false

    @MainActor
    private static func tabBars(in view: UIView) -> [UITabBar] {
        if let bar = view as? UITabBar {
            return [bar]
        }
        return view.subviews.flatMap(tabBars)
    }

    // The tabs take the theme of the bar's controller, which holds the page, and the glass that of the page's scroll view below it.
    @MainActor
    private static func controllerView(of bar: UITabBar) -> UIView? {
        var view: UIView? = bar
        while let each = view, !(each.next is UITabBarController) {
            view = each.superview
        }
        return view
    }

    // The page's media query follows the page's own view, and must keep telling the phone's theme, which the window keeps.
    @available(iOS 26.0, *)
    @MainActor
    private func keepPhoneTheme(of page: UIView, in window: UIWindow) {
        page.overrideUserInterfaceStyle = window.traitCollection.userInterfaceStyle
        if keepsPhoneTheme {
            return
        }
        keepsPhoneTheme = true
        window.registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (window: UIWindow, _: UITraitCollection) in
            page.overrideUserInterfaceStyle = window.traitCollection.userInterfaceStyle
        }
    }
}
`;
}
