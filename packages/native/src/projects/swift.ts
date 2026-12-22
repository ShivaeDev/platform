// Capacitor's template hands the window to SwiftUI, and iOS then asks SwiftUI and not the page for the color of the status bar's text. The app
// keeps a window of UIKit's own with the page as its root, so these two files stand where the template has its SwiftUI app and an empty delegate.
export const APP_SWIFT = `import UIKit

@main
@MainActor
enum PhoneApp {
    static func main() {
        AppDelegate.main()
    }
}
`;

export const SCENE_DELEGATE_SWIFT = `import Capacitor
import UIKit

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
