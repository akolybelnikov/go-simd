import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(resolve("site/analytics.js"), "utf8");

function makeElement(tag) {
  return {
    tag,
    children: [],
    listeners: {},
    hidden: false,
    dataset: {},
    append(...children) { this.children.push(...children); },
    addEventListener(name, callback) { this.listeners[name] = callback; },
    setAttribute(name, value) { this[name] = value; },
    focus() {},
  };
}

function start(consent = null) {
  const head = makeElement("head");
  const body = makeElement("body");
  const footer = makeElement("footer");
  const storage = new Map(consent ? [["simdlab-ga-consent", consent]] : []);
  const document = {
    currentScript: {
      dataset: { gaId: "G-TEST123" },
      src: "https://example.test/go-simd/assets/analytics.js",
    },
    head,
    body,
    createElement: makeElement,
    querySelector(selector) { return selector === "footer" ? footer : null; },
  };
  const localStorage = {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, value); },
  };
  const window = { dataLayer: [] };
  runInNewContext(source, {
    document,
    localStorage,
    URL,
    window,
    console: { warn() {}, error() {} },
  });
  return { body, footer, head, storage, window };
}

function noticeFor(body) {
  return body.children.find((element) => element.className === "analytics-consent");
}

function actionButton(notice, text) {
  const actions = notice.children.find((element) => element.className === "analytics-consent-actions");
  return actions.children.find((element) => element.textContent === text);
}

test("Google tag is not requested before opt-in", () => {
  const state = start();
  const notice = noticeFor(state.body);
  assert.equal(notice.hidden, false);
  assert.equal(state.head.children.length, 0);
  assert.equal(actionButton(notice, "Allow analytics").textContent, "Allow analytics");
  assert.equal(actionButton(notice, "Decline").textContent, "Decline");
});

test("accepting loads GA4 and stores consent", () => {
  const state = start();
  const notice = noticeFor(state.body);
  actionButton(notice, "Allow analytics").listeners.click();
  assert.equal(notice.hidden, true);
  assert.equal(state.storage.get("simdlab-ga-consent"), "accepted");
  assert.match(state.head.children[0].src, /googletagmanager\.com\/gtag\/js\?id=G-TEST123/);
  assert(state.window.dataLayer.some((call) => [...call][0] === "config" && [...call][1] === "G-TEST123"));
});

test("declining stores the choice without loading GA4", () => {
  const state = start();
  actionButton(noticeFor(state.body), "Decline").listeners.click();
  assert.equal(state.storage.get("simdlab-ga-consent"), "declined");
  assert.equal(state.head.children.length, 0);
});

test("saved consent is honored and can be revoked", () => {
  const state = start("accepted");
  const notice = noticeFor(state.body);
  assert.equal(notice.hidden, true);
  assert.equal(state.head.children.length, 1);
  state.footer.children[0].listeners.click();
  actionButton(notice, "Decline").listeners.click();
  assert.equal(state.storage.get("simdlab-ga-consent"), "declined");
  assert(state.window.dataLayer.some((call) =>
    [...call][0] === "consent" && [...call][1] === "update" && [...call][2].analytics_storage === "denied"));
});
