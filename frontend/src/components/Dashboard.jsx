"use client"

import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

export default function Dashboard({ analysis }) {
  if (!analysis) return null

  const { aiAnalysis, id, sanitizedContent, originalFileName } = analysis
  const severityColors = {
    Critical: "#dc2626",
    High: "#f97316",
    Medium: "#eab308",
    Low: "#22c55e",
  }

  const handleExport = () => {
    try {
      if (!sanitizedContent) {
        alert("No sanitized content available for export")
        return
      }

      console.log("[v0] Exporting sanitized content, size:", sanitizedContent.length)

      // Create a blob from the sanitized content
      const blob = new Blob([sanitizedContent], { type: "text/plain; charset=utf-8" })

      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url

      // Determine filename
      const fileName = originalFileName ? `sanitized_${originalFileName}` : `sanitized_${Date.now()}.log`

      link.download = fileName
      document.body.appendChild(link)
      link.click()

      // Cleanup
      setTimeout(() => {
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      }, 100)

      console.log("[v0] Export successful:", fileName)
    } catch (error) {
      console.error("[v0] Export error:", error)
      alert(`Failed to export file: ${error.message}`)
    }
  }

  const errorTypeData = (aiAnalysis.error_types || []).map((type, idx) => ({
    name: type || `Error ${idx + 1}`,
    value: 1,
  }))

  const modulesData = (aiAnalysis.affected_modules || []).map((module, idx) => ({
    name: module || `Module ${idx + 1}`,
    value: idx + 1,
  }))

  return (
    <div className="space-y-6">
      <button
        onClick={handleExport}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
          />
        </svg>
        Export Sanitized Log
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Summary</h3>
          <p className="text-slate-300 text-sm leading-relaxed">{aiAnalysis.summary}</p>
        </div>

        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Root Cause</h3>
          <p className="text-slate-300 text-sm leading-relaxed">{aiAnalysis.root_cause}</p>
          <div className="mt-4">
            <span
              className="inline-block px-4 py-2 rounded-full text-sm font-semibold"
              style={{
                backgroundColor: severityColors[aiAnalysis.severity],
                color: "white",
                opacity: 0.8,
              }}
            >
              Severity: {aiAnalysis.severity}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {errorTypeData.length > 0 && (
          <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Error Types</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={errorTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name }) => name}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {errorTypeData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][index % 5]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {modulesData.length > 0 && (
          <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Affected Modules</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modulesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569" }} />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Recommendations</h3>
          <ul className="space-y-2">
            {(aiAnalysis.recommendations || []).map((rec, idx) => (
              <li key={idx} className="flex items-start text-slate-300 text-sm">
                <span className="text-green-400 mr-3 font-bold">✓</span>
                <span>{rec}</span>
              </li>
            ))}
            {(!aiAnalysis.recommendations || aiAnalysis.recommendations.length === 0) && (
              <p className="text-slate-500">No recommendations available</p>
            )}
          </ul>
        </div>

        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Duplicate Patterns</h3>
          <ul className="space-y-2">
            {(aiAnalysis.possible_duplicates || []).map((dup, idx) => (
              <li key={idx} className="flex items-start text-slate-300 text-sm">
                <span className="text-yellow-400 mr-3 font-bold">⚠</span>
                <span>{dup}</span>
              </li>
            ))}
            {(!aiAnalysis.possible_duplicates || aiAnalysis.possible_duplicates.length === 0) && (
              <p className="text-slate-500">No duplicate patterns detected</p>
            )}
          </ul>
        </div>
      </div>

      {aiAnalysis.errorSolutions && aiAnalysis.errorSolutions.length > 0 && (
        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Errors & Solutions</h3>
          <div className="space-y-4">
            {aiAnalysis.errorSolutions.map((error, idx) => (
              <div key={idx} className="bg-slate-900 rounded border-l-4 border-red-500 p-4">
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs font-mono bg-red-900 text-red-100 px-2 py-1 rounded">
                    Line {error.lineNumber}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded ${
                      error.severity === "Error" ? "bg-red-900 text-red-100" : "bg-yellow-900 text-yellow-100"
                    }`}
                  >
                    {error.severity}
                  </span>
                </div>
                <p className="text-slate-300 text-sm font-mono mb-2 break-words">{error.message}</p>
                <div className="bg-slate-800 rounded p-3 border-l-2 border-green-500">
                  <p className="text-xs font-semibold text-green-400 mb-1">Solution:</p>
                  <p className="text-slate-300 text-sm">{error.solution}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {aiAnalysis.stack_trace && (
        <div className="bg-slate-800 rounded-lg shadow-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Stack Trace</h3>
          <pre className="bg-slate-900 p-4 rounded border border-slate-700 text-slate-300 text-xs overflow-x-auto whitespace-pre-wrap break-words">
            {aiAnalysis.stack_trace}
          </pre>
        </div>
      )}
    </div>
  )
}
