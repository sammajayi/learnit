/** What the install card should do. Pure, so it can be tested without a browser. */
export type InstallInputs = {
  installedFlag: boolean; // we saw the app installed or running as an installed app on this device
  standalone: boolean;    // this very window is the installed app
  hasDeferredPrompt: boolean; // Chrome gave us a one-tap install
  ios: boolean;
  touch: boolean;         // a phone or tablet, where the browser menu has an install entry
};

/**
 * The card stays until the app is installed: there is no "not now". When the browser has no one-tap install to offer
 * (Chrome only offers it once in a while, and not at all after a person declines it), a phone gets the browser-menu steps instead.
 */
export function decideInstall(i: InstallInputs): "hide" | "prompt" | "ios" | "manual" {
  if (i.installedFlag || i.standalone) return "hide"; // installed means never ask again
  if (i.hasDeferredPrompt) return "prompt";
  if (i.ios) return "ios";
  return i.touch ? "manual" : "hide";
}
