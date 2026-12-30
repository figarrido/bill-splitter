import { type ActionResult } from "@/types/index";

import { CHECK_FAILED, CHECK_NOT_LOADED } from "./messages";

interface Turnstile {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** How long the script, and then the check, may take without an answer. */
const LIMIT_MS = 30_000;

function load(): Promise<Turnstile | undefined> {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    const finish = () => {
      clearTimeout(timer);
      if (!window.turnstile) {
        script.remove();
      }
      resolve(window.turnstile);
    };
    const timer = setTimeout(finish, LIMIT_MS);
    script.onload = finish;
    script.onerror = finish;
    script.src = SCRIPT;
    document.head.append(script);
  });
}

/**
 * Asks Cloudflare whether the visitor is a person, and gives the token that proves it. Tokens are single use, so
 * each call is a new check.
 * `box` stays empty unless the person has to answer; `onWaiting` says when that starts and ends.
 */
export async function captchaToken(
  siteKey: string,
  box: HTMLElement,
  onWaiting: (waiting: boolean) => void,
): Promise<ActionResult<string>> {
  const turnstile = await load();
  if (!turnstile) {
    return { ok: false, error: CHECK_NOT_LOADED };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let widgetId: string | undefined;
  const result = await new Promise<ActionResult<string>>((resolve) => {
    const fail = () => {
      resolve({ ok: false, error: CHECK_FAILED });
      return true; // Handled: Turnstile logs nothing
    };
    const startTimer = () => {
      timer = setTimeout(fail, LIMIT_MS);
    };
    startTimer();
    widgetId = turnstile.render(box, {
      sitekey: siteKey,
      appearance: "interaction-only",
      // The other sizes are at least 300 px wide, more than the form has on a small phone
      size: box.clientWidth < 300 ? "compact" : "flexible",
      theme: "light",
      language: document.documentElement.lang || "auto",
      retry: "never",
      callback: (token: string) => {
        resolve({ ok: true, data: token });
      },
      "error-callback": fail,
      "expired-callback": fail,
      "timeout-callback": fail,
      "unsupported-callback": fail,
      "before-interactive-callback": () => {
        clearTimeout(timer);
        onWaiting(true);
      },
      "after-interactive-callback": () => {
        startTimer();
        onWaiting(false);
      },
    });
  });
  clearTimeout(timer);
  if (widgetId) {
    turnstile.remove(widgetId);
  }
  return result;
}
