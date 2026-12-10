"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { SpecialTool } from "@/components/special-tool"
import { ToolConverter } from "@/components/tool-converter"
import { useI18n } from "@/components/i18n-provider"
import { getSpecialTool } from "@/lib/special-tools"
import { getTool } from "@/lib/tools"

/**
 * Inline the primary tool on SEO landings (/zrob, /dla) so visitors can
 * solve the job without an extra click. Falls back to a CTA for /otworz
 * and utility tools that need their own page shell.
 */
export function EmbeddedToolPanel({
  toolId,
  title,
}: {
  toolId: string
  title?: string
}) {
  const { t, href } = useI18n()
  const special = getSpecialTool(toolId)
  if (special) {
    return (
      <section className="mt-10 rounded-2xl border border-border bg-card/60 p-5 shadow-sm backdrop-blur-sm md:p-6">
        {title ? (
          <h2 className="mb-4 text-lg font-semibold text-foreground">{title}</h2>
        ) : null}
        <SpecialTool tool={special} />
      </section>
    )
  }

  const converter = getTool(toolId)
  if (converter) {
    return (
      <section className="mt-10 rounded-2xl border border-border bg-card/60 p-5 shadow-sm backdrop-blur-sm md:p-6">
        {title ? (
          <h2 className="mb-4 text-lg font-semibold text-foreground">{title}</h2>
        ) : null}
        <ToolConverter tool={converter} />
      </section>
    )
  }

  const openHref = toolId === "otworz" ? "/otworz" : `/tools/${toolId}`
  return (
    <section className="mt-10 rounded-2xl border border-border bg-card/60 p-5 md:p-6">
      <p className="text-sm text-muted-foreground">
        {t.problemIntents?.tryHere ??
          t.audiences?.tryHere ??
          "Open the tool and start right away."}
      </p>
      <Link
        href={href(openHref)}
        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        {title ?? toolId}
        <ArrowUpRight className="size-4 opacity-80" />
      </Link>
    </section>
  )
}
