import { describe, expect, it } from "vitest";

import { getCompactPrompt, getPromptWidth, PROMPT } from "./constants";

describe("terminal prompt helpers", () => {
  it("drops the user and host from the mobile prompt", () => {
    expect(getCompactPrompt(PROMPT)).toBe("~$");
    expect(getCompactPrompt("user@host:~/projects$")).toBe("~/projects$");
  });

  it("keeps prompts without a host separator intact", () => {
    expect(getCompactPrompt("custom$")).toBe("custom$");
  });

  it("reserves one extra cell for the caret", () => {
    expect(getPromptWidth(PROMPT)).toBe(`${PROMPT.length + 1}ch`);
  });
});
