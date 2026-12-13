(() => {
  const tag = document.currentScript;
  const measurementId = tag?.dataset.gaId || "";
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;

  const storageKey = "simdlab-ga-consent";
  let choice = null;
  let tagLoaded = false;

  function readChoice() {
    try {
      return localStorage.getItem(storageKey);
    } catch (error) {
      console.warn("Could not read analytics consent; asking again.", error);
      return null;
    }
  }

  function saveChoice(value) {
    try {
      localStorage.setItem(storageKey, value);
    } catch (error) {
      console.warn("Could not save analytics consent; this choice lasts for this page only.", error);
    }
  }

  function startAnalytics() {
    if (tagLoaded) return;
    tagLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const googleTag = document.createElement("script");
    googleTag.async = true;
    googleTag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    googleTag.onerror = () => console.error("Google Analytics could not be loaded.");
    document.head.append(googleTag);
  }

  const notice = document.createElement("aside");
  notice.className = "analytics-consent";
  notice.setAttribute("aria-label", "Optional analytics choice");
  const message = document.createElement("p");
  message.textContent = "Allow Google Analytics? It records page views and may process browser or device information. SIMD Lab does not send benchmark inputs or results to analytics.";
  const privacy = document.createElement("a");
  privacy.href = new URL("../privacy.html", tag.src).href;
  privacy.textContent = "Privacy details";
  const buttons = document.createElement("div");
  buttons.className = "analytics-consent-actions";
  const accept = document.createElement("button");
  accept.type = "button";
  accept.className = "analytics-accept";
  accept.textContent = "Allow analytics";
  const decline = document.createElement("button");
  decline.type = "button";
  decline.className = "analytics-decline";
  decline.textContent = "Decline";
  buttons.append(accept, decline);
  notice.append(message, privacy, buttons);
  document.body.append(notice);

  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "analytics-settings";
  settings.textContent = "Privacy settings";
  settings.addEventListener("click", () => {
    notice.hidden = false;
    accept.focus();
  });
  document.querySelector("footer")?.append(settings);

  function choose(value) {
    choice = value;
    saveChoice(value);
    notice.hidden = true;
    if (value === "accepted") {
      startAnalytics();
    } else if (tagLoaded) {
      window.gtag("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
  }

  accept.addEventListener("click", () => choose("accepted"));
  decline.addEventListener("click", () => choose("declined"));
  choice = readChoice();
  notice.hidden = choice === "accepted" || choice === "declined";
  if (choice === "accepted") startAnalytics();
})();
