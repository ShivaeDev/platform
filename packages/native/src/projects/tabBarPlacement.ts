// On a folding iPhone the system may move the tabs to the side, and asks only the page's own controller, whose child the bar's is. The plugin
// needs the SDK that knows the property, so no app that compiles lacks it.
export const tabBarPlacement = `
    @available(iOS 27.1, *)
    override var childForPreferredVerticalBarBehavior: UIViewController? {
        children.first { $0 is UITabBarController }
    }
`;
