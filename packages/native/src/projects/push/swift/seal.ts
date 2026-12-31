// Opens what the app's server sealed for this phone, with nothing of the phone but its cryptography, so a test can run it on a Mac.
export const SWIFT_SEAL = `import CryptoKit
import Foundation

struct PushMessage: Decodable {
    let a: String?
    let b: String
    let c: String?
    let d: Double?
    let g: Double?
    let h: String?
    let i: String
    let k: String?
    let o: String?
    let p: String?
    let q: Bool?
    let r: String?
    let t: String
    let u: String?

    static func open(_ sealed: String, key: Data) -> PushMessage? {
        guard let envelope = Data(base64Encoded: sealed),
              let box = try? AES.GCM.SealedBox(combined: envelope),
              let text = try? AES.GCM.open(box, using: SymmetricKey(data: key)) else {
            return nil
        }
        return try? JSONDecoder().decode(PushMessage.self, from: text)
    }
}
`;
