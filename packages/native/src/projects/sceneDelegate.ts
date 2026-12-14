import { noReleaseReason } from "#projects/noReleaseReason.ts";
import type { ProjectPart } from "#projects/Part.ts";

// Capacitor's template with a view controller of its own. WebKit draws the page's color behind the status bar and the keyboard by itself, but
// not once an app has set a color there, and Capacitor sets the launch screen's. The WebView itself keeps that color until the page draws.
export function sceneDelegate(parts: readonly ProjectPart[]): string {
	const reason = noReleaseReason(parts);
	const refusal = reason === undefined ? "" : `\n#if !DEBUG\n#error("${reason}")\n#endif\n`;
	return `import UIKit
import Capacitor
${refusal}
class PageViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.scrollView.backgroundColor = nil
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = PageViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
`;
}
