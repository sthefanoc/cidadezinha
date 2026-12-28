import {
  chooseLocale,
  locales,
  supported,
  type Locale,
} from "@cidadezinha/content";
import i18next from "i18next";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Landing } from "./landing.js";
import { RoomEntry } from "./room.js";

const preference = "cidadezinha.locale";
function initial() {
  let saved = null;
  try {
    saved = localStorage.getItem(preference);
  } catch {
    /* Storage may be disabled. */
  }
  return chooseLocale(saved, navigator.languages);
}
const start = initial();
const i18n = i18next.createInstance();
await i18n.init({
  lng: start,
  fallbackLng: "en",
  resources: locales,
  interpolation: { escapeValue: false },
});
document.documentElement.lang = start;
function App() {
  const [inside, setInside] = useState(false);
  const [locale, setLocale] = useState<Locale>(start);
  const t = i18n.getFixedT(locale);
  function select(next: Locale) {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(preference, next);
    } catch {
      /* Keep the in-memory selection. */
    }
  }
  return (
    <main className="min-h-dvh mx-auto max-w-5xl px-4 sm:px-5 py-6 flex flex-col">
      <fieldset
        aria-label={t("language")}
        className="self-end rounded-full border border-ink/40 p-1 flex"
      >
        {supported.map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={locale === code}
            onClick={() => select(code)}
            className="px-4 min-h-11 font-semibold rounded-full aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {locales[code].label}
          </button>
        ))}
      </fieldset>
      <div className="my-auto py-7 grid gap-8 lg:grid-cols-2 items-center">
        <header className="text-center lg:text-left lg:self-start lg:sticky lg:top-12">
          <img
            src="/art/town.svg"
            alt=""
            className="panorama"
            width="1280"
            height="672"
          />{" "}
          <p className="text-xs font-bold uppercase tracking-widest">
            {t("game")}
          </p>
          <h1 className="font-display font-bold tracking-tight text-clay text-[clamp(2.5rem,7vw,5rem)]">
            Cidadezinha
          </h1>
          <p className="font-display italic text-xl md:text-2xl">
            {t("tagline")}
          </p>
          {!inside && (
            <>
              <p className="mt-4 max-w-md mx-auto lg:mx-0">{t("intro")}</p>
              <nav aria-label={t("landingNav")} className="hero-jumps">
                <a href="#how-it-works" className="hero-jump-link featured">
                  {t("howItWorksCta")}
                </a>
                <a href="#walkthrough" className="hero-jump-link">
                  {t("seeRoundCta")}
                </a>
                <a href="#catalog" className="hero-jump-link">
                  {t("browseTownCta")}
                </a>
              </nav>
            </>
          )}
        </header>
        <RoomEntry t={t} onInside={setInside} />
      </div>
      {!inside && <Landing locale={locale} t={t} />}
    </main>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
