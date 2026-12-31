import { quoted } from "#projects/push/quoted.ts";
import { soundFile } from "#projects/push/soundFile.ts";

export function swiftService(host: string): string {
	return `import UniformTypeIdentifiers
import UserNotifications

// Runs for each notification before the phone shows it. What it cannot open stays the placeholder that came in the open.
class NotificationService: UNNotificationServiceExtension {
    private var loading: URLSessionDownloadTask?

    override func didReceive(_ request: UNNotificationRequest, withContentHandler show: @escaping (UNNotificationContent) -> Void) {
        guard let sealed = request.content.userInfo["s"] as? String,
              let key = PushKey.read(),
              let message = PushMessage.open(sealed, key: key),
              let content = request.content.mutableCopy() as? UNMutableNotificationContent else {
            show(request.content)
            return
        }
        content.title = message.t
        content.body = message.b
        content.categoryIdentifier = message.c ?? ""
        content.interruptionLevel = Self.levels[message.u ?? ""] ?? .active
        content.sound = message.u == "quiet" ? nil : Self.sound(message.o)
        content.threadIdentifier = message.k ?? ""
        content.userInfo = ["push": ["a": message.a, "i": message.i, "r": message.r].compactMapValues { $0 }]
        guard let picture = message.p.flatMap({ URL(string: $0, relativeTo: URL(string: ${quoted(host)})) }) else {
            show(content)
            return
        }
        loading = URLSession.shared.downloadTask(with: picture) { file, response, _ in
            if let file, let attachment = Self.attachment(file, response) {
                content.attachments = [attachment]
            }
            show(content)
        }
        loading?.resume()
    }

    // The load that ends here shows the notification without its picture.
    override func serviceExtensionTimeWillExpire() {
        loading?.cancel()
    }

    // iOS tells the kind of a picture by the end of its file's name.
    private static func attachment(_ file: URL, _ response: URLResponse?) -> UNNotificationAttachment? {
        guard let response = response as? HTTPURLResponse, response.statusCode == 200,
              let ending = response.mimeType.flatMap({ UTType(mimeType: $0) })?.preferredFilenameExtension else {
            return nil
        }
        let named = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathExtension(ending)
        guard (try? FileManager.default.moveItem(at: file, to: named)) != nil else {
            return nil
        }
        return try? UNNotificationAttachment(identifier: "picture", url: named)
    }

    private static let levels: [String: UNNotificationInterruptionLevel] = ["quiet": .passive, "urgent": .timeSensitive]

    // An iPhone that has no such file rings with its own sound.
    private static func sound(_ name: String?) -> UNNotificationSound {
        guard let name else {
            return .default
        }
        return UNNotificationSound(named: UNNotificationSoundName("${soundFile(String.raw`\(name)`)}"))
    }
}
`;
}
