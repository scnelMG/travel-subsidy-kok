import assert from "node:assert/strict";
import { test } from "node:test";

import { shareCourse } from "../src/platform/share.ts";

const payload = {
  title: "강진 지원금 코스",
  text: "이번 주말 신청 가능성을 확인해 보세요.",
  route: "/saved/gangjin-solo-healing-day",
};

test("Given Toss share is available When sharing a saved course Then it uses Toss link and native message first", async () => {
  const calls = [];

  const result = await shareCourse(payload, {
    getTossShareLink: async route => {
      calls.push(["getTossShareLink", route]);
      return "https://toss.im/_m/saved/gangjin-solo-healing-day";
    },
    tossShare: async message => {
      calls.push(["tossShare", message.message]);
    },
    navigator: {
      share: async data => {
        calls.push(["navigator.share", data.url]);
      },
      clipboard: {
        writeText: async text => {
          calls.push(["clipboard.writeText", text]);
        },
      },
    },
  });

  assert.deepEqual(result, { kind: "shared", channel: "toss" });
  assert.deepEqual(calls, [
    ["getTossShareLink", "/saved/gangjin-solo-healing-day"],
    [
      "tossShare",
      "강진 지원금 코스\n이번 주말 신청 가능성을 확인해 보세요.\nhttps://toss.im/_m/saved/gangjin-solo-healing-day",
    ],
  ]);
});

test("Given native share rejects When clipboard is available Then it copies deterministic course text", async () => {
  const calls = [];

  const result = await shareCourse(payload, {
    getTossShareLink: async route => {
      calls.push(["getTossShareLink", route]);
      return "https://toss.im/_m/saved/gangjin-solo-healing-day";
    },
    tossShare: async () => {
      calls.push(["tossShare"]);
      throw new Error("native unavailable");
    },
    navigator: {
      share: async () => {
        calls.push(["navigator.share"]);
        throw new Error("user cancelled");
      },
      clipboard: {
        writeText: async text => {
          calls.push(["clipboard.writeText", text]);
        },
      },
    },
  });

  assert.deepEqual(result, { kind: "copied", channel: "clipboard" });
  assert.deepEqual(calls, [
    ["getTossShareLink", "/saved/gangjin-solo-healing-day"],
    ["tossShare"],
    ["navigator.share"],
    [
      "clipboard.writeText",
      "강진 지원금 코스\n이번 주말 신청 가능성을 확인해 보세요.\nhttps://toss.im/_m/saved/gangjin-solo-healing-day",
    ],
  ]);
});

test("Given no share APIs When sharing Then it reports unavailable without throwing", async () => {
  await assert.doesNotReject(async () => {
    const result = await shareCourse(payload, {});
    assert.deepEqual(result, { kind: "failed", reason: "unavailable" });
  });
});
