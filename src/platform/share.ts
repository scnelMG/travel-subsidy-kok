import { getTossShareLink, share as tossShare } from "@apps-in-toss/web-framework";
import type { CourseSharePayload } from "../data/sharePolicy";

export type ShareResult =
  | {
      readonly kind: "shared";
      readonly channel: "toss" | "web-share";
    }
  | {
      readonly kind: "copied";
      readonly channel: "clipboard";
    }
  | {
      readonly kind: "failed";
      readonly reason: "unavailable" | "rejected";
    };

type TossShare = (message: { readonly message: string }) => Promise<void>;
type TossShareLink = (path: string, ogImageUrl?: string) => Promise<string>;
type ClipboardWriter = {
  readonly writeText: (text: string) => Promise<void>;
};
type WebShareNavigator = {
  readonly share?: (data: ShareData) => Promise<void>;
  readonly clipboard?: ClipboardWriter;
};

type ShareDependencies = {
  readonly tossShare?: TossShare;
  readonly getTossShareLink?: TossShareLink;
  readonly navigator?: WebShareNavigator;
};

const DEFAULT_SHARE_DEPENDENCIES: ShareDependencies = {
  tossShare,
  getTossShareLink,
  navigator: typeof navigator === "undefined" ? undefined : navigator,
};

function formatShareMessage(payload: CourseSharePayload, link: string): string {
  return `${payload.title}\n${payload.text}\n${link}`;
}

function isRejectedShareApi(error: unknown): boolean {
  return error instanceof Error || typeof error !== "undefined";
}

export async function shareCourse(
  payload: CourseSharePayload,
  dependencies: ShareDependencies = DEFAULT_SHARE_DEPENDENCIES,
): Promise<ShareResult> {
  let link = payload.route;

  if (dependencies.tossShare !== undefined && dependencies.getTossShareLink !== undefined) {
    try {
      link = await dependencies.getTossShareLink(payload.route);
      await dependencies.tossShare({ message: formatShareMessage(payload, link) });
      return { kind: "shared", channel: "toss" };
    } catch (error) {
      if (!isRejectedShareApi(error)) {
        return { kind: "failed", reason: "rejected" };
      }
    }
  }

  if (dependencies.navigator?.share !== undefined) {
    try {
      await dependencies.navigator.share({
        title: payload.title,
        text: payload.text,
        url: link,
      });
      return { kind: "shared", channel: "web-share" };
    } catch (error) {
      if (!isRejectedShareApi(error)) {
        return { kind: "failed", reason: "rejected" };
      }
    }
  }

  if (dependencies.navigator?.clipboard?.writeText !== undefined) {
    try {
      await dependencies.navigator.clipboard.writeText(formatShareMessage(payload, link));
      return { kind: "copied", channel: "clipboard" };
    } catch (error) {
      if (isRejectedShareApi(error)) {
        return { kind: "failed", reason: "rejected" };
      }
    }
  }

  return { kind: "failed", reason: "unavailable" };
}
