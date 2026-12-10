import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ArrowLeft, Wrench } from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar"
import { SiteFooter } from "@/components/site-footer"
import { EmbeddedToolPanel } from "@/components/embedded-tool-panel"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { localeHref } from "@/lib/i18n/href"
import {
  PROBLEM_INTENT_IDS,
  getProblemIntent,
} from "@/lib/problem-intents"
import { getTool } from "@/lib/tools"
import { getSpecialTool } from "@/lib/special-tools"
import { getUtilityTool } from "@/lib/utility-tools"
import { getSpecialMeta } from "@/lib/i18n/tool-meta"
import { getUtilityMeta } from "@/lib/i18n/utility-meta"
import type { Locale } from "@/lib/i18n/config"

export function generateStaticParams() {
  return PROBLEM_INTENT_IDS.map((id) => ({ intent: id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; intent: string }>
}): Promise<Metadata> {
  const { locale, intent } = await params
  const dict = await getDictionary(locale)
  const items = (dict.problemIntents?.items ?? {}) as Record<
    string,
    { title: string; desc: string }
  >
  const copy = items[intent]
  const { buildPageMetadata } = await import("@/lib/seo/metadata")
  return buildPageMetadata({
    locale,
    path: `/zrob/${intent}`,
    title: `${copy?.title ?? intent} — Toolando.tech`,
    description: copy?.desc ?? "",
  })
}

export default async function ProblemIntentPage({
  params,
}: {
  params: Promise<{ locale: string; intent: string }>
}) {
  const { locale, intent } = await params
  const toolkit = getProblemIntent(intent)
  if (!toolkit) notFound()

  const dict = await getDictionary(locale)
  const items = (dict.problemIntents?.items ?? {}) as Record<
    string,
    { title: string; desc: string; intro?: string }
  >
  const copy = items[intent]
  const tools = resolveTools(toolkit.toolIds, locale as Locale)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNavbar />
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-32">
        <Link
          href={localeHref(locale, "/")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Toolando
        </Link>
        <p className="mt-6 text-sm font-medium text-primary">
          {dict.problemIntents?.eyebrow ?? "Solve a file problem"}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {copy?.title ?? intent}
        </h1>
        <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          {copy?.intro ?? copy?.desc}
        </p>

        {tools[0] ? (
          <EmbeddedToolPanel
            toolId={tools[0].id}
            title={
              dict.problemIntents?.tryPrimary
                ? `${dict.problemIntents.tryPrimary}: ${tools[0].title}`
                : tools[0].title
            }
          />
        ) : null}

        <h2 className="mt-12 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {dict.problemIntents?.moreTools ?? "Related tools"}
        </h2>
        <ul className="mt-4 space-y-3">
          {tools.map((tool) => (
            <li key={tool.id}>
              <Link
                href={localeHref(locale, tool.href)}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-4 py-3 shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/60"
              >
                <span className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Wrench className="size-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      {tool.title}
                    </span>
                    {tool.hint && (
                      <span className="text-xs text-muted-foreground">
                        {tool.hint}
                      </span>
                    )}
                  </span>
                </span>
                <span className="text-xs text-primary">
                  {dict.problemIntents?.open ?? "Open"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  )
}

function resolveTools(ids: string[], locale: Locale) {
  return ids
    .map((id) => {
      if (id === "otworz") {
        return {
          id,
          href: "/otworz",
          title: "Universal File Assistant",
          hint: "Preview + recommended actions",
        }
      }
      const util = getUtilityTool(id)
      if (util) {
        const meta = getUtilityMeta(locale, util.id)
        return {
          id,
          href: `/tools/${id}`,
          title: meta.name,
          hint: meta.category,
        }
      }
      const special = getSpecialTool(id)
      if (special) {
        const meta = getSpecialMeta(locale, special.id)
        return {
          id,
          href: `/tools/${id}`,
          title: meta?.name ?? special.name,
          hint: meta?.category ?? special.category,
        }
      }
      const converter = getTool(id)
      if (converter) {
        return {
          id,
          href: `/tools/${id}`,
          title: `${converter.from.toUpperCase()} → ${converter.to.toUpperCase()}`,
          hint: converter.category,
        }
      }
      return null
    })
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
}
