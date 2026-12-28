import type { Locale } from "@cidadezinha/content";
import { catalogFor, type CategoryId } from "@cidadezinha/content/catalog";
import type { TFunction } from "i18next";

export const v1Catalog = catalogFor("v1");
export type CatalogCategory = (typeof v1Catalog.categories)[number];
export type CatalogDesign = (typeof v1Catalog.designs)[number];
export type CatalogRole = (typeof v1Catalog.roles)[number];
export type CatalogEvent = (typeof v1Catalog.events)[number];
type HeadingLevel = "h2" | "h3" | "h4";

export function categoryName(categoryId: CategoryId, locale: Locale): string {
  return (
    v1Catalog.categories.find((c) => c.id === categoryId)?.name[locale] ??
    categoryId
  );
}

export function CategoryBadge({
  categoryId,
  locale,
  className = "",
}: {
  categoryId: CategoryId;
  locale: Locale;
  className?: string;
}) {
  return (
    <span className={`catalog-category-pill ${categoryId} ${className}`.trim()}>
      <img
        className="catalog-category-icon"
        src={`/art/categories/${categoryId}.svg`}
        alt=""
        width="22"
        height="22"
      />
      <span>{categoryName(categoryId, locale)}</span>
    </span>
  );
}

export function DevelopmentCard({
  design,
  locale,
  t,
  headingLevel: Heading = "h3",
}: {
  design: CatalogDesign;
  locale: Locale;
  t: TFunction;
  headingLevel?: HeadingLevel;
}) {
  return (
    <article className={`catalog-dev-card ${design.category}`}>
      <div className={`catalog-dev-banner ${design.category}`}>
        <img
          className="catalog-category-icon"
          src={`/art/categories/${design.category}.svg`}
          alt=""
          width="24"
          height="24"
        />
        <span>{categoryName(design.category, locale)}</span>
      </div>
      <img
        className="catalog-dev-art"
        src={`/art/designs/${design.id}.svg`}
        alt=""
        width="320"
        height="210"
      />
      <div className="catalog-dev-body">
        <Heading className="catalog-card-title">{design.name[locale]}</Heading>
        <div className="catalog-dev-effects">
          {design.income > 0 ? (
            <p className="catalog-dev-income">
              {t("income", { count: design.income })}
            </p>
          ) : (
            <p className="catalog-dev-steady">{t("catalogNoIncome")}</p>
          )}
          {design.evidence > 0 && (
            <p className="catalog-dev-risk">
              <span aria-hidden="true">▲ </span>
              {t("risk")}
            </p>
          )}
        </div>
        <dl className="catalog-dev-stats">
          <div>
            <dt>{t("cost")}</dt>
            <dd>{t("coins", { count: design.cost })}</dd>
          </div>
          <div className="text-right">
            <dt>{t("prestige")}</dt>
            <dd>★ {design.prestige}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

export function RoleCard({
  role,
  locale,
  t,
  headingLevel: Heading = "h3",
}: {
  role: CatalogRole;
  locale: Locale;
  t: TFunction;
  headingLevel?: HeadingLevel;
}) {
  return (
    <article className="catalog-role-card">
      <div className="catalog-role-header">
        <img
          className="catalog-role-portrait"
          src={`/art/roles/${role.id}.svg`}
          alt=""
          width="88"
          height="88"
        />
        <div className="min-w-0">
          <Heading className="catalog-card-title">{role.name[locale]}</Heading>
          <p className="catalog-role-meta">{t("catalogOncePerTurn")}</p>
        </div>
      </div>
      <p className="catalog-role-power">{role.power[locale]}</p>
    </article>
  );
}

export function HeadlineCard({
  event,
  locale,
  t,
  headingLevel: Heading = "h3",
}: {
  event: CatalogEvent;
  locale: Locale;
  t: TFunction;
  headingLevel?: HeadingLevel;
}) {
  const triggerKey =
    event.effect.kind === "owner"
      ? "catalogTriggerOwner"
      : event.effect.kind === "builder"
        ? "catalogTriggerBuilder"
        : event.effect.kind === "contributor"
          ? "catalogTriggerCouncil"
          : event.effect.kind === "diversity"
            ? "catalogTriggerDiversity"
            : "catalogTriggerQuiet";

  return (
    <article className="catalog-headline-card">
      <div className="catalog-headline-masthead">
        <span>{t("today")}</span>
        <span>{t("catalogHeadlineBonus")}</span>
      </div>
      <img
        className="catalog-headline-art"
        src={`/art/events/${event.id}.svg`}
        alt=""
        width="320"
        height="210"
      />
      <div className="catalog-headline-tags">
        <span className="catalog-trigger-chip">{t(triggerKey)}</span>
        {("category" in event.effect ? event.effect.category : null) &&
          "category" in event.effect && (
            <CategoryBadge categoryId={event.effect.category} locale={locale} />
          )}
      </div>
      <Heading className="catalog-headline-title">{event.name[locale]}</Heading>
      <p className="catalog-headline-desc">{event.description[locale]}</p>
    </article>
  );
}
