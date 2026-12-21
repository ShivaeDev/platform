import { quoted } from "#projects/push/quoted.ts";

// The extension runs while the phone is locked, so the key can be read from the first unlock on. The app's own keychain group stays the
// first of its groups and with that the default, or the login would move into the one that the extension reads.
export function swiftKey(id: string): string {
	return `import Foundation
import Security

enum PushKey {
    private static func item(_ account: String) -> [CFString: Any] {
        [kSecClass: kSecClassGenericPassword, kSecAttrService: ${quoted(`${id}.push`)}, kSecAttrAccount: account]
    }

    static func read() -> Data? {
        var found: CFTypeRef?
        let query = item("device-key").merging([kSecReturnData: true]) { _, new in new }
        return SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess ? found as? Data : nil
    }

    static func make() -> Data? {
        if let kept = read() {
            return kept
        }
        var key = Data(count: 32)
        let filled = key.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, 32, $0.baseAddress!) }
        guard filled == errSecSuccess, let group = sharedGroup() else {
            return nil
        }
        let added = item("device-key").merging([
            kSecAttrAccessGroup: group,
            kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
            kSecValueData: key
        ]) { _, new in new }
        return SecItemAdd(added as CFDictionary, nil) == errSecSuccess ? key : nil
    }

    // A group begins with the team that signed the app, which only the keychain tells: it names the group of what the app stores without one.
    private static func sharedGroup() -> String? {
        var found: CFTypeRef?
        let query = item("group").merging([kSecReturnAttributes: true]) { _, new in new }
        if SecItemCopyMatching(query as CFDictionary, &found) == errSecItemNotFound {
            let added = query.merging([kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly, kSecValueData: Data()]) { _, new in new }
            SecItemAdd(added as CFDictionary, &found)
        }
        return ((found as? [CFString: Any])?[kSecAttrAccessGroup] as? String).map { "\\($0).push" }
    }
}
`;
}
