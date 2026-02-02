"use client"

import { useState } from "react"
import { uploadAndAnalyze } from "../api"

export default function UploadForm({ onAnalysisComplete }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [fileUploaded, setFileUploaded] = useState(false)
  const [sensitiveDataPreview, setSensitiveDataPreview] = useState([])

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      if (selectedFile.name.endsWith(".log") || selectedFile.name.endsWith(".txt")) {
        setFile(selectedFile)
        extractSensitiveDataPreview(selectedFile)
        setError("")
        setFileUploaded(true)
      } else {
        setError("Please select a .log or .txt file")
        setFile(null)
        setFileUploaded(false)
        setSensitiveDataPreview([])
      }
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && (droppedFile.name.endsWith(".log") || droppedFile.name.endsWith(".txt"))) {
      setFile(droppedFile)
      extractSensitiveDataPreview(droppedFile)
      setError("")
      setFileUploaded(true)
    } else {
      setError("Please drop a .log or .txt file")
      setFile(null)
      setFileUploaded(false)
      setSensitiveDataPreview([])
    }
  }

  const extractSensitiveDataPreview = (selectedFile) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target.result
      console.log("[v0] File loaded for preview:", selectedFile.name, content.length, "bytes")

      const sensitivePatterns = [
        { regex: /([\w.-]+@[\w.-]+\.\w+)/g, type: "EMAIL" },
        { regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, type: "IP_ADDRESS" },
        { regex: /(?:api[_-]?key)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "API_KEY" },
        { regex: /(?:password|passwd)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "PASSWORD" },
        { regex: /(?:token|bearer)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "TOKEN" },
        { regex: /(?:secret|secret_key)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "SECRET_KEY" },
        { regex: /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, type: "PHONE_NUMBER" },
        { regex: /\b\d{3}-\d{2}-\d{4}\b/g, type: "SSN" },
        { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, type: "CREDIT_CARD" },
      ]

      const foundSensitiveData = []
      sensitivePatterns.forEach(({ regex, type }) => {
        let match
        while ((match = regex.exec(content)) !== null) {
          const value = match[0].substring(0, 80)
          foundSensitiveData.push({ type, value })
        }
      })

      console.log("[v0] Sensitive data found:", foundSensitiveData.length)
      setSensitiveDataPreview(foundSensitiveData)
    }
    reader.onerror = () => {
      setError("Failed to read file")
      setSensitiveDataPreview([])
    }
    reader.readAsText(selectedFile)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) {
      setError("Please select a file")
      return
    }

    setLoading(true)
    setError("")

    try {
      console.log("[v0] Analyzing file:", file.name)
      const response = await uploadAndAnalyze(file)
      console.log("[v0] Analysis successful")

      onAnalysisComplete({
        id: response.analysisId,
        originalFileName: file.name,
        aiAnalysis: response.analysis,
        sanitizedContent: response.sanitizedContent, // Added to pass sanitized content for export
        uploadedAt: new Date().toISOString(),
      })
      setFile(null)
      setFileUploaded(false)
      setSensitiveDataPreview([])
      const fileInput = document.querySelector('input[type="file"]')
      if (fileInput) fileInput.value = ""
    } catch (err) {
      console.error("[v0] Analysis error:", err)
      setError(err.message || "Analysis failed")
    } finally {
      setLoading(false)
    }
  }

  const groupedSensitiveData = sensitiveDataPreview.reduce((acc, item) => {
    if (!acc[item.type]) acc[item.type] = []
    acc[item.type].push(item)
    return acc
  }, {})

  const typeLabels = {
    EMAIL: "📧 Email",
    IP_ADDRESS: "🌐 IP Address",
    API_KEY: "🔑 API Key",
    PASSWORD: "🔐 Password",
    TOKEN: "🎫 Token",
    SECRET_KEY: "🤫 Secret Key",
    PHONE_NUMBER: "📱 Phone Number",
    SSN: "🆔 SSN",
    CREDIT_CARD: "💳 Credit Card",
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center hover:border-slate-500 transition-colors cursor-pointer bg-slate-700/20"
      >
        <input
          type="file"
          accept=".log,.txt"
          onChange={handleFileChange}
          className="hidden"
          id="file-input"
          disabled={loading}
        />
        <label htmlFor="file-input" className="cursor-pointer block">
          <svg className="mx-auto h-12 w-12 text-slate-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-slate-200 font-medium">{file ? file.name : "Click to upload or drag a file"}</p>
          <p className="text-slate-400 text-sm mt-1">.log or .txt files</p>
        </label>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm font-medium">
          {error}
        </div>
      )}

      {fileUploaded && Object.keys(groupedSensitiveData).length > 0 && (
        <div className="bg-slate-900 rounded-lg border border-slate-700 overflow-hidden">
          <div className="bg-slate-800 px-4 py-2 border-b border-slate-700">
            <p className="text-sm font-semibold text-slate-300">
              Extracting Sensitive Data ({sensitiveDataPreview.length} items detected)
            </p>
          </div>
          <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {Object.entries(groupedSensitiveData).map(([type, items]) => (
              <div key={type} className="bg-slate-800 p-3 rounded border border-red-900/30">
                <p className="text-red-400 text-xs font-semibold mb-2">{typeLabels[type] || type}</p>
                <div className="space-y-1">
                  {items.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="text-slate-400 text-xs font-mono break-all">
                      {item.value}
                    </div>
                  ))}
                  {items.length > 3 && <p className="text-slate-500 text-xs">+{items.length - 3} more...</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {fileUploaded && Object.keys(groupedSensitiveData).length === 0 && (
        <div className="bg-green-900/20 border border-green-700 text-green-300 px-4 py-3 rounded-lg text-sm font-medium">
          ✓ No sensitive data detected in this file
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !fileUploaded}
        className="w-full bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
      >
        {loading ? "Analyzing..." : "Analyze Log"}
      </button>
    </form>
  )
}
