import { describe, it, expect } from "vitest";
import { decideInstall } from "../../frontend/lib/installDecision";

const base = { installedFlag: false, standalone: false, hasDeferredPrompt: false, ios: false, touch: false };

describe("install card", () => {
  it("offers one-tap install when the browser allows it", () => { expect(decideInstall({ ...base, hasDeferredPrompt: true })).toBe("prompt"); });
  it("shows the Share steps on iPhone", () => { expect(decideInstall({ ...base, ios: true, touch: true })).toBe("ios"); });
  it("shows the browser-menu steps on a phone when the browser offers no one-tap install", () => { expect(decideInstall({ ...base, touch: true })).toBe("manual"); });
  it("stays quiet on a desktop with no install offer", () => { expect(decideInstall(base)).toBe("hide"); });
  it("keeps showing for someone who declined or missed the prompt: nothing a person taps hides it", () => {
    expect(decideInstall({ ...base, touch: true })).toBe("manual");
    expect(decideInstall({ ...base, ios: true, touch: true })).toBe("ios");
  });
  it("never shows again once installed, even if the browser would still offer it", () => {
    expect(decideInstall({ ...base, installedFlag: true, hasDeferredPrompt: true })).toBe("hide");
    expect(decideInstall({ ...base, installedFlag: true, ios: true, touch: true })).toBe("hide");
  });
  it("hides inside the installed app", () => { expect(decideInstall({ ...base, standalone: true, hasDeferredPrompt: true })).toBe("hide"); });
});
