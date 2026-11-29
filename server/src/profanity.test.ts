import { expect, test } from "vitest";
import { filterChat } from "./profanity.js";

test("masks English profanity without masking substrings in ordinary words", () => {
  expect(filterChat("SHIT! Class assignment is done.")).toBe(
    "••••! Class assignment is done.",
  );
  expect(filterChat("ｆｕｃｋ f\u200buck")).toBe("•••• ••••");
});

test("masks Thai terms adjacent to Thai text and preserves the rest", () => {
  expect(filterChat("เฮ้ไอ้เหี้ย ไปไหน")).toBe("เฮ้•••••••• ไปไหน");
  expect(filterChat("สวัสดีทุกคน")).toBe("สวัสดีทุกคน");
});
