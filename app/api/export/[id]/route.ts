import { analysesStore } from "../../lib/analyses-store"

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    console.log("[v0] Export: Fetching analysis for id:", id)

    const analysis = analysesStore.get(id)

    if (!analysis) {
      console.log("[v0] Export: Analysis not found for id:", id)
      return new Response(JSON.stringify({ error: "Analysis not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    }

    const sanitizedContent = analysis.sanitizedContent
    const originalFileName = analysis.originalFileName || "sanitized_log.txt"
    const extension = originalFileName.toLowerCase().endsWith(".log") ? ".log" : ".log"
    const fileName = `sanitized_${Date.now()}${extension}`

    console.log("[v0] Export: Creating file:", fileName, "Size:", sanitizedContent.length)

    return new Response(sanitizedContent, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": Buffer.byteLength(sanitizedContent).toString(),
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    })
  } catch (error) {
    console.error("[v0] Export error:", error)
    return new Response(JSON.stringify({ error: "Export failed", details: String(error) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
