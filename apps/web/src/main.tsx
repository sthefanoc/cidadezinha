import {
  bakery,
  chooseLocale,
  locales,
  supported,
  type Locale,
} from "@cidadezinha/content";
import i18next from "i18next";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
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
    <main className="min-h-dvh mx-auto max-w-5xl px-5 py-6 flex flex-col">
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
            <p className="mt-4 max-w-sm mx-auto lg:mx-0">{t("intro")}</p>
          )}
        </header>
        <RoomEntry t={t} onInside={setInside} />
      </div>
      {!inside && (
        <section
          className="w-full max-w-sm self-center mt-8 mb-10"
          aria-live="polite"
        >
          <div className="deck" aria-hidden="true">
            {["role", "development", "event"].map((id) => (
              <img key={id} alt="" src={`/art/${id}Back.svg`} />
            ))}
          </div>
          <p className="text-center mb-3 uppercase font-bold tracking-widest text-xs">
            {t("sample")}
          </p>
          <article className="bg-paper border-2 border-ink rounded-3xl overflow-hidden shadow-[0_6px_0_#273931]">
            <img
              src="/art/designs/bakery.svg"
              width="380"
              height="200"
              alt=""
              className="w-full border-b-2 border-ink"
            />
            <div className="p-6">
              <div className="flex justify-between items-center gap-2">
                <h2 className="font-display text-3xl font-bold">
                  {t(bakery.id)}
                </h2>
                <span className="rounded-full px-3 py-1 bg-honey text-sm font-bold">
                  {t(bakery.category)}
                </span>
              </div>
              <p className="my-4">{t("income", { count: bakery.income })}</p>
              <dl className="flex justify-between border-t border-ink/30 pt-4">
                <div>
                  <dt>{t("cost")}</dt>
                  <dd className="font-bold text-xl">
                    {t("coins", { count: bakery.cost })}
                  </dd>
                </div>
                <div className="text-right">
                  <dt>{t("prestige")}</dt>
                  <dd className="font-bold text-xl">{bakery.prestige}</dd>
                </div>
              </dl>
            </div>
          </article>
        </section>
      )}
    </main>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
