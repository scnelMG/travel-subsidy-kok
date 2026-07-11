import { openURL } from "@apps-in-toss/web-framework";

type OfficialSourceLink = {
  readonly url: string;
  readonly lastCheckedAt: string;
};

type OfficialUrlActionInput = {
  readonly officialUrl: string;
  readonly sourceLinks: readonly OfficialSourceLink[];
  readonly statusLabel: string;
  readonly now?: Date;
};

export type OfficialUrlAction =
  | {
      readonly kind: "supported";
      readonly label: "공식 페이지에서 신청해요";
      readonly url: string;
    }
  | {
      readonly kind: "unavailable";
      readonly label: "공식 안내를 먼저 확인해요";
      readonly reason:
        | "invalid_url"
        | "missing_source"
        | "stale_source"
        | "ineligible_status";
      readonly message: string;
    };

export type OpenOfficialUrlResult =
  | {
      readonly kind: "opened";
      readonly channel: "toss" | "browser";
    }
  | {
      readonly kind: "failed";
      readonly reason: "unavailable" | "rejected" | "popup_blocked";
      readonly message: string;
    };

type ExternalUrlDependencies = {
  readonly openURL?: (url: string) => Promise<unknown>;
  readonly browserWindow?: {
    readonly open?: (
      url: string,
      target: string,
      features: string,
    ) => object | null;
  };
};

const STALE_AFTER_DAYS = 7;
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EXTERNAL_URL_DEPENDENCIES: ExternalUrlDependencies = {
  openURL,
  browserWindow: typeof window === "undefined" ? undefined : window,
};

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch (error) {
    if (error instanceof TypeError) {
      return false;
    }
    throw error;
  }
}

function daysSince(dateText: string, now: Date): number | undefined {
  const checkedAt = Date.parse(`${dateText}T00:00:00+09:00`);

  if (Number.isNaN(checkedAt)) {
    return undefined;
  }

  return Math.floor((now.getTime() - checkedAt) / DAY_IN_MS);
}

function unavailableAction(
  reason: Exclude<OfficialUrlAction, { readonly kind: "supported" }>["reason"],
  message: string,
): OfficialUrlAction {
  return {
    kind: "unavailable",
    label: "공식 안내를 먼저 확인해요",
    reason,
    message,
  };
}

export function resolveOfficialUrlAction(
  input: OfficialUrlActionInput,
): OfficialUrlAction {
  if (input.statusLabel !== "신청접수중") {
    return unavailableAction(
      "ineligible_status",
      "신청 상태가 확정되지 않아 공식 안내에서 조건을 먼저 확인해 주세요.",
    );
  }

  if (!isHttpsUrl(input.officialUrl)) {
    return unavailableAction(
      "invalid_url",
      "공식 HTTPS 주소가 확인된 경우에만 공식 페이지를 열 수 있어요.",
    );
  }

  const matchingSource = input.sourceLinks.find(
    sourceLink => sourceLink.url === input.officialUrl,
  );

  if (matchingSource === undefined) {
    return unavailableAction(
      "missing_source",
      "공식 출처 목록과 정확히 일치하는 주소가 있을 때만 공식 페이지를 열 수 있어요.",
    );
  }

  const sourceAgeDays = daysSince(matchingSource.lastCheckedAt, input.now ?? new Date());

  if (sourceAgeDays === undefined || sourceAgeDays > STALE_AFTER_DAYS) {
    return unavailableAction(
      "stale_source",
      "공식 출처 확인일이 오래되어 최신 안내를 먼저 다시 확인해 주세요.",
    );
  }

  return {
    kind: "supported",
    label: "공식 페이지에서 신청해요",
    url: input.officialUrl,
  };
}

function isHandledOpenError(error: unknown): boolean {
  return error instanceof Error || typeof error !== "undefined";
}

function openBrowserFallback(
  url: string,
  browserWindow: ExternalUrlDependencies["browserWindow"],
): OpenOfficialUrlResult {
  if (browserWindow?.open === undefined) {
    return {
      kind: "failed",
      reason: "unavailable",
      message: "공식 페이지를 열 수 있는 브라우저 기능을 찾지 못했어요.",
    };
  }

  try {
    const popup = browserWindow.open(url, "_blank", "noopener,noreferrer");

    if (popup === null) {
      return {
        kind: "failed",
        reason: "popup_blocked",
        message: "공식 페이지를 열지 못했어요. 팝업 차단을 해제한 뒤 다시 시도해 주세요.",
      };
    }

    return { kind: "opened", channel: "browser" };
  } catch (error) {
    if (isHandledOpenError(error)) {
      return {
        kind: "failed",
        reason: "rejected",
        message: "공식 페이지를 열지 못했어요. 잠시 후 공식 안내 링크를 직접 확인해 주세요.",
      };
    }

    return {
      kind: "failed",
      reason: "rejected",
      message: "공식 페이지를 열지 못했어요. 잠시 후 공식 안내 링크를 직접 확인해 주세요.",
    };
  }
}

export async function openOfficialUrl(
  url: string,
  dependencies: ExternalUrlDependencies = DEFAULT_EXTERNAL_URL_DEPENDENCIES,
): Promise<OpenOfficialUrlResult> {
  if (dependencies.openURL !== undefined) {
    try {
      await dependencies.openURL(url);
      return { kind: "opened", channel: "toss" };
    } catch (error) {
      if (!isHandledOpenError(error)) {
        return {
          kind: "failed",
          reason: "rejected",
          message: "공식 페이지를 열지 못했어요. 잠시 후 공식 안내 링크를 직접 확인해 주세요.",
        };
      }
    }
  }

  return openBrowserFallback(url, dependencies.browserWindow);
}
