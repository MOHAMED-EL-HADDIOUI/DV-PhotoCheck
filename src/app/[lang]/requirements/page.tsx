import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  ExternalLink,
  ImagePlus,
  Info,
  ScanFace,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { LocalizedLink as Link } from "@/i18n/link";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { formatNumber } from "@/i18n/format";
import { getTranslator } from "@/i18n/server";
import {
  formatBytes,
  formatRange,
  getActiveRequirementsProfile,
} from "@/lib/requirements/profile";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = getTranslator(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return {
    title: t("Requirements"),
    description: t(
      "The current U.S. Diversity Visa photo rules used by DV PhotoCheck — dimensions, file size, composition, expression, background, and the statements only you can confirm.",
    ),
  };
}

const profile = getActiveRequirementsProfile();

const STAT_KEYS = [
  { label: "Output size", detail: "pixels, square" },
  { label: "Format", detail: "color, sRGB" },
  { label: "File size", detail: "bytes maximum" },
  { label: "Freshness", detail: "photo taken within" },
] as const;

const CONFIRMATIONS = [
  "The photo was taken within the last six months.",
  "It reflects your current appearance and has not been submitted before.",
  "It has not been digitally altered to change your appearance.",
  "You are not wearing eyeglasses or headphones.",
  "You are wearing everyday clothing.",
  "Any religious head covering leaves the full face visible and unshadowed.",
] as const;

export default async function RequirementsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const t = getTranslator(locale);

  const RULE_ROWS = [
    {
      rule: t("Dimensions"),
      official: t("Exactly {width} × {height} px, square", {
        width: profile.technical.outputWidthPx,
        height: profile.technical.outputHeightPx,
      }),
      app: t(
        "Measured from decoded pixels; the editor locks the export to this exact size.",
      ),
    },
    {
      rule: t("Format"),
      official: "JPEG",
      app: t("Detected from file content, not the file extension."),
    },
    {
      rule: t("File size"),
      official: t("At or under {bytes} bytes", {
        bytes: formatNumber(profile.technical.maxFileBytes, locale),
      }),
      app: t(
        "Exact encoded byte count; the export is re-encoded until it fits.",
      ),
    },
    {
      rule: t("Color"),
      official: t("Color image, 24-bit sRGB"),
      app: t(
        "Color-space inspection; the export canvas is rendered to sRGB.",
      ),
    },
    {
      rule: t("Head height"),
      official: t("{range} of the image", {
        range: formatRange(profile.composition.headHeightPercent),
      }),
      app: t("Face-landmark measurement compared against the official range."),
    },
    {
      rule: t("Eye level"),
      official: t("{range} from the bottom", {
        range: formatRange(profile.composition.eyeHeightPercent),
      }),
      app: t("Landmark-derived eye line compared against the official range."),
    },
    {
      rule: t("Centering"),
      official: t("Head centered and facing forward"),
      app: t(
        "Pass within ±{pass}%, review up to ±{review}%.",
        {
          pass: profile.composition.horizontalCenter.passMax,
          review: profile.composition.horizontalCenter.reviewMax,
        },
      ),
    },
    {
      rule: t("Head tilt and orientation"),
      official: t("Head level and square to the camera"),
      app: t(
        "Pass at ≤{tilt}°, review up to {tiltReview}° tilt and {orientation}° orientation.",
        {
          tilt: profile.composition.headTilt.passMax,
          tiltReview: profile.composition.headTilt.reviewMax,
          orientation: profile.composition.headOrientation.reviewMax,
        },
      ),
    },
    {
      rule: t("Expression"),
      official: t("Neutral expression, both eyes open"),
      app: t(
        "Blendshape thresholds; anything uncertain is escalated to manual review.",
      ),
    },
    {
      rule: t("Background"),
      official: t("Plain white or off-white, no objects or shadows"),
      app: t(
        "Luma, saturation, uniformity, edge density, shadow, and lighting ranges.",
      ),
    },
    {
      rule: t("Image quality"),
      official: t("Sharp, correctly exposed, no compression artifacts"),
      app: t("Sharpness, exposure, clipping, and blockiness metrics."),
    },
    {
      rule: t("Photo date"),
      official: t("Taken within the last {months} months", {
        months: profile.authenticity.freshWithinMonths,
      }),
      app: t("Cannot be proven from pixels; you confirm it explicitly."),
    },
  ];

  const statValues = [
    `${profile.technical.outputWidthPx} × ${profile.technical.outputHeightPx}`,
    "JPEG",
    formatNumber(profile.technical.maxFileBytes, locale),
    t("{months} months", { months: profile.authenticity.freshWithinMonths }),
  ];

  return (
    <div className="container-page py-9 sm:py-12">
      <PageHeading
        eyebrow={t("Requirements profile · v{version}", {
          version: profile.version,
        })}
        title={t("The photo rules, without the guesswork.")}
        description={t(
          "Every rule below comes from the Department of State's current Diversity Visa photo instructions. Numbers marked “official” are theirs; values marked “app guidance” are our conservative way of applying qualitative wording.",
        )}
        actions={
          <>
            <Button asChild size="sm">
              <Link href="/upload">
                <ImagePlus aria-hidden="true" />
                {t("Check a photo")}
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/docs">{t("How it works")}</Link>
            </Button>
          </>
        }
      />

      <Alert variant="info" className="mt-8">
        <Info aria-hidden="true" />
        <div>
          <AlertTitle>{t("Official instructions always win")}</AlertTitle>
          <AlertDescription>
            {t(
              "This profile was reviewed on {date}. Requirements can change between program years — confirm the current instructions on travel.state.gov before you submit an entry. A passing check is not a guarantee of acceptance.",
              { date: profile.verifiedOn },
            )}
          </AlertDescription>
        </div>
      </Alert>

      <section aria-labelledby="at-a-glance" className="mt-10">
        <h2
          id="at-a-glance"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("At a glance")}
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STAT_KEYS.map((stat, index) => (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5 shadow-sm"
            >
              <dt className="text-xs font-semibold text-muted-foreground">
                {t(stat.label)}
              </dt>
              <dd className="mt-1.5 font-serif text-2xl font-semibold tracking-[-0.03em]">
                {statValues[index]}
              </dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                {t(stat.detail)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="rule-by-rule" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="rule-by-rule"
              className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
            >
              {t("Rule by rule")}
            </h2>
            <p className="mt-2 max-w-2xl text-[0.9375rem] leading-6 text-muted-foreground">
              {t(
                "Official rules are quoted in plain language. The right-hand column explains how this app measures or verifies each one.",
              )}
            </p>
          </div>
          <Badge variant="outline">
            <ShieldCheck className="size-3" aria-hidden="true" />
            {t("Profile {version}", { version: profile.version })}
          </Badge>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[46rem] text-start text-sm">
            <thead className="border-b border-border bg-secondary/40">
              <tr className="text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                <th scope="col" className="px-4 py-3">
                  {t("Rule")}
                </th>
                <th scope="col" className="px-4 py-3">
                  {t("Official requirement")}
                </th>
                <th scope="col" className="px-4 py-3">
                  {t("How the app checks it")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/75">
              {RULE_ROWS.map((row) => (
                <tr key={row.rule} className="align-top">
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-[0.8125rem] font-semibold text-foreground"
                  >
                    {row.rule}
                  </th>
                  <td className="px-4 py-3.5 text-[0.8125rem] leading-5 text-foreground">
                    {row.official}
                  </td>
                  <td className="px-4 py-3.5 text-[0.8125rem] leading-5 text-muted-foreground">
                    {row.app}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {t(
            "Upload safety limits are separate from the submission rules: this app accepts JPEG, PNG, or WebP up to {size}, at least {dimension} px on the short edge.",
            {
              size: formatBytes(profile.technical.maxUploadBytes),
              dimension: profile.technical.minSourceDimensionPx,
            },
          )}
        </p>
      </section>

      <section aria-labelledby="app-guidance" className="mt-12">
        <h2
          id="app-guidance"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("App guidance for qualitative rules")}
        </h2>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-6 text-muted-foreground">
          {t(
            "The Department of State describes these qualities in words. The values below are not official thresholds — they are the point at which this app passes, asks for review, or asks for correction.",
          )}
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ScanFace className="size-4 text-primary" aria-hidden="true" />
                {t("Composition")}
              </p>
              <dl className="mt-3 grid gap-2 text-xs leading-5">
                <Row
                  label={t("Head height target")}
                  value={`${profile.composition.targetHeadHeightPercent}%`}
                />
                <Row
                  label={t("Eye height target")}
                  value={`${profile.composition.targetEyeHeightPercent}%`}
                />
                <Row
                  label={t("Center tolerance")}
                  value={t("±{pass}% pass, ±{review}% review", {
                    pass: profile.composition.horizontalCenter.passMax,
                    review: profile.composition.horizontalCenter.reviewMax,
                  })}
                />
                <Row
                  label={t("Edge margin")}
                  value={t("{value}% minimum", {
                    value: profile.composition.headEdgeMarginPercent,
                  })}
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                {t("Expression")}
              </p>
              <dl className="mt-3 grid gap-2 text-xs leading-5">
                <Row
                  label={t("Eye blink")}
                  value={t("≤{pass} pass, ≤{review} review", {
                    pass: profile.expression.eyeBlink.passMax,
                    review: profile.expression.eyeBlink.reviewMax,
                  })}
                />
                <Row
                  label={t("Smile")}
                  value={t("≤{pass} pass, ≤{review} review", {
                    pass: profile.expression.smile.passMax,
                    review: profile.expression.smile.reviewMax,
                  })}
                />
                <Row
                  label={t("Jaw open")}
                  value={t("≤{pass} pass, ≤{review} review", {
                    pass: profile.expression.jawOpen.passMax,
                    review: profile.expression.jawOpen.reviewMax,
                  })}
                />
                <Row
                  label={t("Eye aspect ratio")}
                  value={t("closed ≤{closed}, open ≥{open}", {
                    closed: profile.expression.eyeAspectRatio.closedMax,
                    open: profile.expression.eyeAspectRatio.openMin,
                  })}
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                {t("Background & quality")}
              </p>
              <dl className="mt-3 grid gap-2 text-xs leading-5">
                <Row
                  label={t("White luma")}
                  value={t("≥{pass} pass, ≥{review} review", {
                    pass: profile.background.whiteLumaMin,
                    review: profile.background.whiteLumaReviewMin,
                  })}
                />
                <Row
                  label={t("Uniformity spread")}
                  value={t("≤{pass} pass, ≤{review} review", {
                    pass: profile.background.uniformityStdPassMax,
                    review: profile.background.uniformityStdReviewMax,
                  })}
                />
                <Row
                  label={t("Sharpness")}
                  value={t("≥{pass} pass, ≥{review} review", {
                    pass: profile.quality.sharpnessPassMin,
                    review: profile.quality.sharpnessReviewMin,
                  })}
                />
                <Row
                  label={t("Exposure mean")}
                  value={`${profile.quality.exposureMeanMin} – ${profile.quality.exposureMeanMax}`}
                />
              </dl>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="confirmations" className="mt-12">
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="border-b border-border bg-secondary/30 px-5 py-4">
            <h2
              id="confirmations"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <Check className="size-4 text-primary" aria-hidden="true" />
              {t("What only you can confirm")}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {t(
                "A camera cannot prove these. The app asks you to confirm them before it labels a photo ready.",
              )}
            </p>
          </div>
          <ul className="grid gap-3 p-5 sm:grid-cols-2">
            {CONFIRMATIONS.map((item) => (
              <li
                key={item}
                className="flex gap-2.5 text-[0.8125rem] leading-5 text-foreground"
              >
                <Check
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                {t(item)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="sources" className="mt-12">
        <h2
          id="sources"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("Official sources")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {profile.sources.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/35"
            >
              <p className="flex items-start justify-between gap-3 text-sm font-semibold text-foreground group-hover:text-primary">
                {source.title}
                <ExternalLink
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </p>
              {source.note ? (
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {source.note}
                </p>
              ) : null}
              <span className="sr-only">{t("(opens in a new tab)")}</span>
            </a>
          ))}
        </div>
      </section>

      <section aria-labelledby="disclaimers" className="mt-12">
        <h2
          id="disclaimers"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("Important limits")}
        </h2>
        <ul className="mt-4 space-y-3">
          {profile.disclaimers.map((disclaimer) => (
            <li
              key={disclaimer}
              className="flex gap-2.5 rounded-lg border border-border/70 bg-secondary/20 px-4 py-3 text-[0.8125rem] leading-5 text-muted-foreground"
            >
              <Info
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              {t(disclaimer)}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold">
            {t("Ready to check a photo against these rules?")}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {t("Files are inspected in your browser. Nothing is uploaded.")}
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">
            {t("Start a local check")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end font-semibold text-foreground">{value}</dd>
    </div>
  );
}
