import { STANDING_TYPE } from "@shivaedev/push/wire.ts";

// What stands on the lock screen and around the camera. The app and the extension that draws it both hold these types: iOS matches them by
// their names, and runs a button's answer in the app although the extension draws the button.
export function swiftStanding(): string {
	return `struct ${STANDING_TYPE}: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var b: String?
        var s: String?
        var t: String?
    }

    let b: String
    let s: String
    let t: String
}

@available(iOS 17.0, *)
struct StandingAnswer: LiveActivityIntent {
    static let title: LocalizedStringResource = "Answer"
    static let isDiscoverable = false

    @Parameter(title: "Action") var action: String
    @Parameter(title: "Activity") var activity: String
    @Parameter(title: "Answer") var answer: String

    init() {}

    init(action: String, activity: String, answer: String) {
        self.action = action
        self.activity = activity
        self.answer = answer
    }

    func perform() async throws -> some IntentResult {
        let sent = ["action": action, "answer": answer]
        let (status, title, body) = await withCheckedContinuation { (then: CheckedContinuation<(Int?, String?, String?), Never>) in
            PushHost.post(sent) { status, reply in
                then.resume(returning: (status, reply?["title"] as? String, reply?["body"] as? String))
            }
        }
        let shown = Activity<${STANDING_TYPE}>.activities.first { $0.id == activity }
        if status == 200, let title, let body {
            await shown?.update(ActivityContent(state: ${STANDING_TYPE}.ContentState(b: body, s: shown?.content.state.s, t: title), staleDate: nil))
        } else if status == 204 || status == 410 {
            await shown?.end(nil, dismissalPolicy: .immediate)
        }
        return .result()
    }
}
`;
}
