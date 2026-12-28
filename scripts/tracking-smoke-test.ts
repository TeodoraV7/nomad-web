/**
 * Tracking smoke test: the browser-checkable criteria of docs/soft_launch_tracking_spec.md §8.
 *
 *   bun run test:tracking -- --base-url=https://hipnomad.com
 *   bun run test:tracking -- --base-url=http://localhost:8787 --headed
 *
 * First time on a computer: `bunx playwright install chromium`.
 *
 * When to run it: after any deploy that touches tracking, consent or the experiment, and for the QA
 * of a new variant before it goes live (against `wrangler dev`, as production still runs the old
 * experiment). By hand only, never in CI or on a schedule: every run writes about 8 exposures and
 * 18 cookie decisions to the database behind the site. They are all internal (`?qa=1`). The form
 * is never submitted, so no signup is created.
 *
 * The experiment comes from src/experiments/config.ts, so check out the version that is deployed.
 * `--lang=en` runs one language only. `--block=gtm|exposure` blocks that request, to
 * show that the test notices.
 */
import { parseArgs } from "node:util";
import { chromium, type Browser, type Page, type Request, type ViewportSize } from "playwright";
import { ACTIVE_EXPERIMENT, HERO_CONTENT_BY_VARIANT } from "../src/experiments/config";
import { getDictionary, LOCALES, type Locale } from "../src/i18n";
import { INTERNAL_STORAGE_KEY } from "../src/lib/attribution";
import { CONSENT_STORAGE_KEY } from "../src/lib/consent";
import { activeVariantFor, FIRST_SEEN_KEY, VISITOR_ID_KEY } from "../src/lib/experiment";

const EXPOSURE_KEY = `hn_exp_${ACTIVE_EXPERIMENT.id}`;
/** Typed into the form to check that it never reaches the dataLayer, GA4 or the server. */
const TEST_EMAIL = "smoke-test@example.com";
/** How long to wait for something that must happen, and before saying that it did not. */
const TIMEOUT = 15_000;
const QUIET = 4_000;

const VIEWPORTS: Record<string, ViewportSize> = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1280, height: 800 },
};

const { values: args } = parseArgs({
  options: {
    "base-url": { type: "string" },
    block: { type: "string" },
    lang: { type: "string" },
    headed: { type: "boolean", default: false },
  },
});

function usage(message: string): never {
  console.error(
    `${message}\nUsage: bun run test:tracking -- --base-url=https://hipnomad.com [--lang=en|es|sr] [--headed] [--block=gtm|exposure]`,
  );
  process.exit(2);
}
if (!args["base-url"]) usage("--base-url is required.");
if (args.block && !["gtm", "exposure"].includes(args.block)) usage("Unknown --block value.");
const langs = LOCALES.filter((l) => !args.lang || l === args.lang);
if (!langs.length) usage("Unknown --lang value.");
const baseUrl = args["base-url"].replace(/\/+$/, "");

class CheckError extends Error {}
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new CheckError(message);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Wait until `get` returns something truthy; fail with `message` when it does not in time. */
async function until<T>(get: () => T | Promise<T>, message: string): Promise<NonNullable<T>> {
  const deadline = Date.now() + TIMEOUT;
  for (;;) {
    const value = await get();
    if (value) return value;
    check(Date.now() < deadline, message);
    await sleep(100);
  }
}

/** One dataLayer push. `gtag` calls (arguments objects) become `{ gtag: [...] }`. */
type Push = Record<string, unknown> & { event?: string; gtag?: unknown[] };

/** Runs in the page before any script: copies every push, in order, before GTM sees it. */
function recordDataLayer() {
  const log: string[] = [];
  const seen = (item: unknown) => {
    const isArguments = Object.prototype.toString.call(item) === "[object Arguments]";
    const value = isArguments ? { gtag: Array.from(item as ArrayLike<unknown>) } : item;
    // GTM's own events can hold DOM elements, which JSON cannot represent
    return JSON.stringify(value, (_key, v: unknown) => (v instanceof Node ? "[node]" : v)) ?? "{}";
  };
  const layer: unknown[] = [];
  layer.push = (...items: unknown[]) => {
    for (const item of items) log.push(seen(item));
    return Array.prototype.push.apply(layer, items);
  };
  Object.assign(window, { dataLayer: layer, __pushes: log });
}

class Session {
  readonly collects: { url: string; body: string; status: number | null }[] = [];
  readonly exposures: Request[] = [];
  readonly decisions: Request[] = [];
  /** Requests that carry the test email: a signup attempt or a leak. */
  readonly emailLeaks: string[] = [];
  gtm: "none" | "loaded" | "failed" = "none";

  private constructor(readonly page: Page) {}

  static async open(browser: Browser, viewport: ViewportSize, visitorId?: string) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(recordDataLayer);
    if (visitorId) {
      await context.addInitScript(([key, id]) => localStorage.setItem(key, id), [
        VISITOR_ID_KEY,
        visitorId,
      ] as const);
    }
    const session = new Session(await context.newPage());
    await session.watch();
    return session;
  }

  private async watch() {
    const { page } = this;
    await page.route("**/*", async (route) => {
      const request = route.request();
      const body = request.postData() ?? "";
      const sent = decodeURIComponentSafe(request.url() + body);
      if (sent.includes(TEST_EMAIL)) {
        // Never let it through: on the site's own server this would create a signup
        this.emailLeaks.push(new URL(request.url()).host + new URL(request.url()).pathname);
        return route.abort();
      }
      if (args.block === "gtm" && isGtm(request)) return route.abort();
      if (args.block === "exposure" && isExposure(request)) return route.abort();
      return route.continue();
    });
    page.on("request", (request) => {
      if (isExposure(request)) this.exposures.push(request);
      if (isDecision(request)) this.decisions.push(request);
      if (isCollect(request)) {
        const hit = {
          url: request.url(),
          body: request.postData() ?? "",
          status: null as number | null,
        };
        this.collects.push(hit);
        void request.response().then(
          (response) => (hit.status = response?.status() ?? null),
          () => undefined,
        );
      }
    });
    page.on("requestfinished", (request) => {
      if (isGtm(request)) this.gtm = "loaded";
    });
    page.on("requestfailed", (request) => {
      if (isGtm(request)) this.gtm = "failed";
    });
  }

  async visit(lang: Locale) {
    const response = await this.page.goto(`${baseUrl}/${lang}?qa=1`, { waitUntil: "load" });
    check(response?.ok(), `the page did not load (HTTP ${response?.status() ?? "no response"})`);
    await until(
      () => this.gtm !== "none",
      "the page did not request GTM (built without VITE_GTM_ID?)",
    );
    check(this.gtm === "loaded", "GTM was blocked or failed to load: nothing can reach GA4");
  }

  async pushes(): Promise<Push[]> {
    const log = await this.page.evaluate(
      () => (window as unknown as { __pushes: string[] }).__pushes,
    );
    return log.map((entry) => JSON.parse(entry) as Push);
  }

  stored(key: string) {
    return this.page.evaluate((k) => localStorage.getItem(k), key);
  }

  async consent() {
    const raw = await this.stored(CONSENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as { analytics?: string }).analytics : null;
  }

  async choose(label: string) {
    await this.page
      .locator('[role="dialog"][aria-labelledby="cookie-title"]')
      .getByRole("button", { name: label, exact: true })
      .click({ timeout: TIMEOUT });
  }

  close() {
    return this.page.context().close();
  }
}

function decodeURIComponentSafe(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
const isGtm = (r: Request) => r.url().startsWith("https://www.googletagmanager.com/gtm.js");
const isCollect = (r: Request) => {
  const { hostname, pathname } = new URL(r.url());
  return /(^|\.)(google-analytics|analytics\.google)\.com$/.test(hostname)
    ? pathname.endsWith("/collect")
    : false;
};
/** Server function calls have hashed URLs, so they are told apart by the fields they send. */
const isSiteCall = (r: Request) => r.method() === "POST" && r.url().startsWith(`${baseUrl}/`);
const isExposure = (r: Request) =>
  isSiteCall(r) && /first_seen_at/.test(r.postData() ?? "") && !isSignup(r);
const isSignup = (r: Request) => /"email"/.test(r.postData() ?? "");
const isDecision = (r: Request) => isSiteCall(r) && /"decision"/.test(r.postData() ?? "");

const isConsent = (p: Push, action: "default" | "update") =>
  p.gtag?.[0] === "consent" && p.gtag[1] === action;
const consentState = (p: Push | undefined) =>
  (p?.gtag?.[2] as Record<string, string> | undefined)?.["analytics_storage"];

/** The site's own events: everything track() pushes carries experiment_id. */
const isSiteEvent = (p: Push) => "experiment_id" in p;

function checkConsentDefault(pushes: Push[], expected: string) {
  const consent = pushes.findIndex((p) => isConsent(p, "default"));
  const gtm = pushes.findIndex((p) => p.event === "gtm.js");
  check(consent >= 0, "no Consent Mode default was pushed");
  check(consent < gtm, "the Consent Mode default was pushed after GTM started");
  const state = consentState(pushes[consent]);
  check(state === expected, `Consent Mode default is "${state}", expected "${expected}"`);
}

/** Rules for every push so far. `enrolledFrom`: index from which site events must have a variant. */
function checkPushes(pushes: Push[], variant: string | null, enrolledFrom: number) {
  pushes.forEach((p, i) => {
    const name = p.event ?? (p.gtag ? "a gtag call" : "a push without event");
    check(!JSON.stringify(p).includes("@"), `"@" in the dataLayer (${name})`);
    if (!isSiteEvent(p)) return;
    check(p["traffic_type"] === "internal", `${name} has no traffic_type "internal"`);
    check(
      p["experiment_id"] === ACTIVE_EXPERIMENT.id,
      `the site runs experiment "${String(p["experiment_id"])}", this checkout has "${ACTIVE_EXPERIMENT.id}"`,
    );
    const expected = i >= enrolledFrom ? variant : null;
    check(
      p["variant"] === expected,
      `${name} has variant ${JSON.stringify(p["variant"])}, expected ${JSON.stringify(expected)}`,
    );
  });
}

function checkQuiet(s: Session, when: string) {
  check(s.collects.length === 0, `GA4 request ${when}`);
  check(s.exposures.length === 0, `exposure call ${when}`);
}

async function checkFirstVisit(s: Session, lang: Locale) {
  await s.visit(lang);
  await s.page
    .locator("#cookie-title")
    .waitFor({ timeout: TIMEOUT })
    .catch(() => {
      throw new CheckError("the cookie banner is not visible on a first visit");
    });
  check((await s.stored(INTERNAL_STORAGE_KEY)) === "1", "?qa=1 did not mark the browser internal");
  await sleep(QUIET);
  checkQuiet(s, "before a cookie choice");
  const pushes = await s.pushes();
  checkConsentDefault(pushes, "denied");
  checkPushes(pushes, null, Infinity);
}

async function reject(s: Session, lang: Locale) {
  await checkFirstVisit(s, lang);
  await s.choose(getDictionary(lang).cookie.reject);
  await until(() => s.decisions.length > 0, "the cookie decision was not sent to the server");
  await sleep(QUIET);
  check((await s.consent()) === "denied", "hn_consent is not denied after Reject");
  checkQuiet(s, "after Reject");
  check((await s.stored(VISITOR_ID_KEY)) === null, "a visitor ID was stored after Reject");
  checkPushes(await s.pushes(), null, Infinity);
}

/** Accept and check enrolment, the order of the pushes, the exposure and GA4. */
async function acceptAndEnrol(s: Session, lang: Locale) {
  await s.choose(getDictionary(lang).cookie.accept);
  await until(() => s.exposures.length > 0, "no exposure call after Accept");
  const visitorId = await until(() => s.stored(VISITOR_ID_KEY), "no visitor ID after Accept");
  const variant = activeVariantFor(visitorId);
  await until(
    async () => (await s.stored(EXPOSURE_KEY)) === variant,
    "the exposure call was blocked or failed: the server did not confirm the row",
  );
  check((await s.consent()) === "granted", "hn_consent is not granted after Accept");
  await until(
    () => s.collects.some((c) => c.status === 204),
    s.collects.length
      ? `GA4 did not answer 204 (got ${s.collects.map((c) => c.status ?? "no response").join(", ")})`
      : "no GA4 request after Accept",
  );
  await sleep(QUIET);
  check(s.exposures.length === 1, `${s.exposures.length} exposure calls, expected exactly 1`);

  const pushes = await s.pushes();
  const update = pushes.findIndex((p) => isConsent(p, "update"));
  const granted = pushes.findIndex((p) => p.event === "consent_granted");
  const exposure = pushes.findIndex((p) => p.event === "ab_exposure");
  check(consentState(pushes[update]) === "granted", "no consent update to granted");
  check(
    update < granted && granted < exposure,
    "wrong order: expected consent update → consent_granted → ab_exposure",
  );
  check(
    pushes.filter((p) => p.event === "ab_exposure").length === 1,
    "ab_exposure was pushed more than once",
  );
  checkPushes(pushes, variant, exposure);
  return { visitorId, variant };
}

async function checkReload(
  s: Session,
  lang: Locale,
  before: { visitorId: string; variant: string },
) {
  const firstSeen = await s.stored(FIRST_SEEN_KEY);
  s.gtm = "none";
  await s.visit(lang);
  await until(
    async () => (await s.pushes()).some((p) => p.event === "ab_exposure"),
    "no ab_exposure push after a reload",
  );
  await sleep(QUIET);
  check((await s.stored(VISITOR_ID_KEY)) === before.visitorId, "the visitor ID changed on reload");
  check((await s.stored(FIRST_SEEN_KEY)) === firstSeen, "hn_first_seen_at changed on reload");
  check(s.exposures.length === 1, "a second exposure call after a reload");
  check((await s.page.locator("#cookie-title").count()) === 0, "the banner is back after a reload");
  const pushes = await s.pushes();
  check(!pushes.some((p) => p.event === "consent_granted"), "consent_granted pushed on a reload");
  checkConsentDefault(pushes, "granted");
  checkPushes(
    pushes,
    before.variant,
    pushes.findIndex((p) => p.event === "ab_exposure"),
  );
}

/** Submit the form with only an email: validation stops it, and the email must go nowhere. */
async function checkFormPrivacy(s: Session, variant: string) {
  await s.page.locator("#wl-email").fill(TEST_EMAIL);
  await s.page.locator("#wl-email").press("Enter");
  await until(
    async () => (await s.pushes()).some((p) => p.event === "waitlist_error"),
    "no waitlist_error after an incomplete form",
  );
  await sleep(QUIET);
  check(s.emailLeaks.length === 0, `the typed email was sent to ${s.emailLeaks.join(", ")}`);
  const pushes = await s.pushes();
  check(
    pushes.some((p) => p.event === "waitlist_form_start"),
    "no waitlist_form_start after using the form",
  );
  checkPushes(
    pushes,
    variant,
    pushes.findIndex((p) => p.event === "ab_exposure"),
  );
  for (const { url, body } of s.collects) {
    check(!decodeURIComponentSafe(url + body).includes("@"), '"@" in a GA4 request');
    // "em" is where Google puts a hashed email (user-provided data)
    check(!/[?&\n]em=/.test(`${url}\n${body}`), "a GA4 request carries a hashed email");
    check(
      new URL(url).searchParams.get("tt") === "internal",
      "a GA4 request is not marked internal",
    );
  }
}

async function accept(s: Session, lang: Locale) {
  await checkFirstVisit(s, lang);
  const enrolment = await acceptAndEnrol(s, lang);
  await checkReload(s, lang, enrolment);
  await checkFormPrivacy(s, enrolment.variant);
}

/** A fixed synthetic visitor per variant, so both are always covered and add one row at most. */
function syntheticVisitor(variant: string) {
  for (let n = 0; n < 1000; n++) {
    const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    if (activeVariantFor(id) === variant) return id;
  }
  throw new Error(`No synthetic visitor for variant ${variant}`);
}

async function heroOf(s: Session, lang: Locale, variant: keyof typeof HERO_CONTENT_BY_VARIANT) {
  await s.visit(lang);
  const enrolment = await acceptAndEnrol(s, lang);
  check(enrolment.variant === variant, `assigned ${enrolment.variant}, expected ${variant}`);
  const expected = getDictionary(lang).hero.variants[HERO_CONTENT_BY_VARIANT[variant]].headline;
  const headline = (await s.page.locator("#hero h1").innerText()).trim();
  check(headline === expected, `${variant} shows "${headline}", expected "${expected}"`);
}

interface Scenario {
  name: string;
  viewport: ViewportSize;
  visitorId?: string;
  run: (s: Session) => Promise<void>;
}

const scenarios: Scenario[] = [];
for (const lang of langs) {
  for (const [device, viewport] of Object.entries(VIEWPORTS)) {
    const at = `${lang} ${device}`;
    scenarios.push({ name: `${at}: reject`, viewport, run: (s) => reject(s, lang) });
    scenarios.push({
      name: `${at}: accept, reload, form`,
      viewport,
      run: (s) => accept(s, lang),
    });
  }
  for (const variant of ACTIVE_EXPERIMENT.variants) {
    scenarios.push({
      name: `${lang}: hero of variant ${variant}`,
      viewport: VIEWPORTS["desktop"]!,
      visitorId: syntheticVisitor(variant),
      run: (s) => heroOf(s, lang, variant),
    });
  }
}

console.log(`Tracking smoke test: ${baseUrl}, experiment ${ACTIVE_EXPERIMENT.id}`);
const browser = await chromium.launch({ headless: !args.headed });
let failed = 0;
const queue = [...scenarios];
async function worker() {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const session = await Session.open(browser, next.viewport, next.visitorId);
    try {
      await next.run(session);
      console.log(`  pass  ${next.name}`);
    } catch (error) {
      failed++;
      const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);
      console.log(`  FAIL  ${next.name}\n        ${reason}`);
    } finally {
      await session.close();
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();
console.log(`${scenarios.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
