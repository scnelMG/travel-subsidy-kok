export type PlatformBackHandler = () => void;

export type PlatformBackSubscription = (handler: PlatformBackHandler) => () => void;

export type PlatformCapabilities = {
  readonly navigation: {
    readonly primitive: "tds-top-navigation";
  };
  readonly safeArea: {
    readonly strategy: "css-env";
  };
  readonly back: {
    readonly subscribe: PlatformBackSubscription;
  };
};

export function createBrowserPlatformCapabilities(): PlatformCapabilities {
  return {
    navigation: {
      primitive: "tds-top-navigation",
    },
    safeArea: {
      strategy: "css-env",
    },
    back: {
      subscribe: () => () => undefined,
    },
  };
}

export const platformCapabilities = createBrowserPlatformCapabilities();
