import { NATIVE_PUSH } from "#nativePush.ts";

// The plugin that the page calls, and Capacitor's names for what iOS tells the app of its address.
export function swiftPlugin(): string {
	return `extension AppDelegate {
    @objc(application:didRegisterForRemoteNotificationsWithDeviceToken:)
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    @objc(application:didFailToRegisterForRemoteNotificationsWithError:)
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }
}

@objc(${NATIVE_PUSH})
class ${NATIVE_PUSH}: CAPPlugin, CAPBridgedPlugin {
    let identifier = "${NATIVE_PUSH}"
    let jsName = "${NATIVE_PUSH}"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "make", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise)
    ]

    override func load() {
        if let router = bridge?.notificationRouter {
            PushCenter.shared.connect(to: router)
        }
    }

    @objc func make(_ call: CAPPluginCall) {
        guard let key = PushKey.make() else {
            call.reject("The keychain took no key, which needs the app's keychain groups in its signature")
            return
        }
        call.resolve(Self.kept(key))
    }

    @objc func read(_ call: CAPPluginCall) {
        call.resolve(Self.kept(PushKey.read()))
    }

    private static func kept(_ key: Data?) -> [String: Any] {
        #if DEBUG
        let apns = "development"
        #else
        let apns = "production"
        #endif
        return ["allowed": true, "apns": apns].merging(key.map { ["key": $0.base64EncodedString()] } ?? [:]) { _, new in new }
    }
}
`;
}
