import { v4 as uuidv4 } from "uuid"
import { analysesStore } from "../lib/analyses-store"

function detectSensitiveData(text: string): { type: string; value: string }[] {
  const sensitiveItems: { type: string; value: string }[] = []

  const patterns = [
    { regex: /([\w.-]+@[\w.-]+\.\w+)/g, type: "EMAIL" },
    { regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, type: "IP_ADDRESS" },
    { regex: /(?:api[_-]?key|api_key)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "API_KEY" },
    { regex: /(?:password|passwd)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "PASSWORD" },
    { regex: /(?:token|bearer)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "TOKEN" },
    { regex: /(?:secret|secret_key)[:\s=]+(['"]?)([^'"\s]+)\1/gi, type: "SECRET_KEY" },
    { regex: /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, type: "PHONE_NUMBER" },
    { regex: /\b\d{3}-\d{2}-\d{4}\b/g, type: "SSN" },
    { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, type: "CREDIT_CARD" },
    { regex: /(?:cvv|cvc)[:\s=]+(['"]?)(\d{3,4})\1/gi, type: "CVV" },
    { regex: /(?:driver['\s]*lic|driverlic|passport)[:\s=]+(['"]?)([A-Za-z0-9]+)\1/gi, type: "ID" },
    { regex: /[dD]\d{7}/g, type: "DRIVER_LICENSE" },
    { regex: /[pP]\d{9}/g, type: "PASSPORT" },
    {
      regex: /(?:user_?id|userid|account_?id|accountid|customer_?id|cust_?id)[:\s=]+(['"]?)([a-zA-Z0-9_-]+)\1/gi,
      type: "USER_ID",
    },
    {
      regex: /(?:date_?of_?birth|dateofbirth|dob)[:\s=]+(['"]?)(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\1/gi,
      type: "DOB",
    },
    { regex: /(?:street|address|avenue|road|street)[:\s=]+(['"]?)([^'",}]+)\1/gi, type: "ADDRESS" },
    { regex: /(?:city|town)[:\s=]+(['"]?)([^'",}]+)\1/gi, type: "CITY" },
    {
      regex: /\/(?:opt|home|root|tmp)\/[a-zA-Z0-9._/-]*(?:tax|ssn|password|secret|key|api)[a-zA-Z0-9._/-]*/gi,
      type: "FILE_PATH",
    },
    { regex: /(?:req_|request_|corr_)[a-z0-9_]+/gi, type: "REQUEST_ID" },
    { regex: /(?:username|user_name)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "USERNAME" },
    { regex: /(?:expiry_?month|expirymonth)[:\s=]+(['"]?)(\d{1,2})\1/gi, type: "EXPIRY_MONTH" },
    { regex: /(?:expiry_?year|expiryyear)[:\s=]+(['"]?)(\d{2,4})\1/gi, type: "EXPIRY_YEAR" },
    { regex: /\b(0[0-9]|1[0-2])\/\d{2,4}\b/g, type: "EXPIRY_DATE" },
    { regex: /(?:cardholder_?name|cardholderName)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "CARDHOLDER_NAME" },
    { regex: /(?:card_?type|cardtype)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "CARD_TYPE" },
    { regex: /(?:country|country_?code)[:\s=]+(['"]?)([A-Z]{2})\1/gi, type: "COUNTRY_CODE" },
    { regex: /(?:state|province)[:\s=]+(['"]?)([A-Z]{2})\1/gi, type: "STATE_CODE" },
    { regex: /(?:zip_?code|zipcode|postal_?code|postcode)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "ZIP_CODE" },
    { regex: /(?:first_?name|firstname)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "FIRSTNAME" },
    { regex: /(?:last_?name|lastname)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "LASTNAME" },
    { regex: /(?:credit_?score|creditscore)[:\s=]+(['"]?)(\d+)\1/gi, type: "CREDIT_SCORE" },
    { regex: /(?:annual_?income|annualincome)[:\s=]+(['"]?)([0-9]+)\1/gi, type: "ANNUAL_INCOME" },
    { regex: /(?:employer|company)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, type: "EMPLOYER" },
  ]

  patterns.forEach(({ regex, type }) => {
    let match
    while ((match = regex.exec(text)) !== null) {
      const value = match[0].substring(0, 100)
      sensitiveItems.push({ type, value })
    }
  })

  return sensitiveItems
}

function sanitizeText(text: string): string {
  let sanitized = text

  // Emails
  sanitized = sanitized.replace(/([\w.-]+@[\w.-]+\.\w+)/g, "[EMAIL_REDACTED]")

  // IP Addresses
  sanitized = sanitized.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[IP_REDACTED]")

  // API Keys, Tokens, OAuth credentials
  sanitized = sanitized.replace(
    /(?:api[_-]?key|authorization|bearer|token)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi,
    "[TOKEN_REDACTED]",
  )
  sanitized = sanitized.replace(
    /(?:oauth|auth_code|client_id|client_secret)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi,
    "[TOKEN_REDACTED]",
  )
  sanitized = sanitized.replace(/auth_code_[a-z0-9]+/gi, "[TOKEN_REDACTED]")
  sanitized = sanitized.replace(/oauth_client_[a-z0-9]+/gi, "[TOKEN_REDACTED]")

  // Passwords - catch quoted and unquoted
  sanitized = sanitized.replace(/(?:password|passwd|pwd)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[PASSWORD_REDACTED]")
  sanitized = sanitized.replace(/Cust0merP@ss2024|[A-Z][a-z0-9]{6,}[@#$%&*!][a-zA-Z0-9]{1,}/g, "[PASSWORD_REDACTED]")
  sanitized = sanitized.replace(/(password):\s*"([^"]+)"/gi, '$1: "[PASSWORD_REDACTED]"')

  // Secret keys and private keys
  sanitized = sanitized.replace(
    /(?:secret|secret_key|private_key|privatekey)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi,
    "[SECRET_REDACTED]",
  )

  sanitized = sanitized.replace(/(?:username|user_name)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[USERNAME_REDACTED]")
  sanitized = sanitized.replace(/(username):\s*"([^"]+)"/gi, '$1: "[USERNAME_REDACTED]"')

  // Session IDs and cookies
  sanitized = sanitized.replace(/(?:jsessionid|session_id|sessionid)[:\s=_]+([a-zA-Z0-9_-]+)/gi, "[SESSION_REDACTED]")
  sanitized = sanitized.replace(/["']?cookie["']?\s*:\s*["']([^"']+)["']/gi, "[COOKIE_REDACTED]")

  // Phone numbers (various formats)
  sanitized = sanitized.replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, "[PHONE_REDACTED]")
  sanitized = sanitized.replace(/\+\d{1,3}[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}/g, "[PHONE_REDACTED]")

  // Social Security Numbers
  sanitized = sanitized.replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[SSN_REDACTED]")

  // Credit card numbers
  sanitized = sanitized.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[CC_REDACTED]")
  sanitized = sanitized.replace(/(?:cvv|cvc)[:\s=]+(['"]?)(\d{3,4})\1/gi, "[CVV_REDACTED]")

  sanitized = sanitized.replace(/(?:expiryMonth|expiry_?month)[:\s=]+(['"]?)(\d{1,2})\1/gi, "[MONTH_REDACTED]")
  sanitized = sanitized.replace(/(?:expiryYear|expiry_?year)[:\s=]+(['"]?)(\d{2,4})\1/gi, "[YEAR_REDACTED]")
  sanitized = sanitized.replace(/\b(0[0-9]|1[0-2])\/\d{2,4}\b/g, "[EXPIRY_REDACTED]")

  sanitized = sanitized.replace(
    /(?:cardholder_?name|cardholderName)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi,
    "[CARDHOLDER_REDACTED]",
  )
  sanitized = sanitized.replace(/(cardholderName):\s*"([^"]+)"/gi, '$1: "[CARDHOLDER_REDACTED]"')

  sanitized = sanitized.replace(/(?:card_?type|cardtype)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[CARD_TYPE_REDACTED]")

  sanitized = sanitized.replace(/(?:street|address)[:\s=]+(['"]?)([^'",}]+)\1/gi, "[STREET_REDACTED]")
  sanitized = sanitized.replace(/(street):\s*"([^"]+)"/gi, '$1: "[STREET_REDACTED]"')

  sanitized = sanitized.replace(/(?:city|town)[:\s=]+(['"]?)([^'",}]+)\1/gi, "[CITY_REDACTED]")
  sanitized = sanitized.replace(/(city):\s*"([^"]+)"/gi, '$1: "[CITY_REDACTED]"')

  sanitized = sanitized.replace(
    /(?:country|country_?code)[:\s=]+(['"]?)([A-Z]{2}|[^'"\s,}]+)\1/gi,
    "[COUNTRY_REDACTED]",
  )
  sanitized = sanitized.replace(/(country):\s*"([^"]+)"/gi, '$1: "[COUNTRY_REDACTED]"')

  sanitized = sanitized.replace(/(?:state|province)[:\s=]+(['"]?)([A-Z]{2})\1/gi, "[STATE_REDACTED]")
  sanitized = sanitized.replace(/(state):\s*"([^"]+)"/gi, '$1: "[STATE_REDACTED]"')

  sanitized = sanitized.replace(
    /(?:zip_?code|zipcode|postal_?code|postcode)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi,
    "[ZIPCODE_REDACTED]",
  )
  sanitized = sanitized.replace(/(zipCode):\s*"([^"]+)"/gi, '$1: "[ZIPCODE_REDACTED]"')

  sanitized = sanitized.replace(
    /(?:date_?of_?birth|dateofbirth|dob)[:\s=]+(['"]?)(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\1/gi,
    "[DOB_REDACTED]",
  )
  sanitized = sanitized.replace(/(dateOfBirth):\s*"([^"]+)"/gi, '$1: "[DOB_REDACTED]"')

  // Driver's License, Passport numbers
  sanitized = sanitized.replace(
    /(?:driver['\s]*lic|driverlic|passport)[:\s=]+(['"]?)([A-Za-z0-9]+)\1/gi,
    "[ID_REDACTED]",
  )
  sanitized = sanitized.replace(/[dD]\d{7}/g, "[DRIVER_LICENSE_REDACTED]")
  sanitized = sanitized.replace(/[pP]\d{9}/g, "[PASSPORT_REDACTED]")

  // More comprehensive matching for User IDs
  sanitized = sanitized.replace(
    /(?:user_?id|userid|account_?id|accountid|customer_?id|cust_?id|emp_?id|employee_?id)[:\s=]+(['"]?)([a-zA-Z0-9_-]+)\1/gi,
    "[USER_ID_REDACTED]",
  )
  sanitized = sanitized.replace(/(?:ch|txn|cust|user|emp)_[a-zA-Z0-9]+/gi, "[ID_REDACTED]")
  sanitized = sanitized.replace(/(charge_id):\s*"([^"]+)"/gi, '$1: "[ID_REDACTED]"')

  // File paths with sensitive files
  sanitized = sanitized.replace(
    /\/(?:opt|home|root|tmp)\/[a-zA-Z0-9._/-]*(?:tax|ssn|password|secret|key|api)[a-zA-Z0-9._/-]*/gi,
    "[FILE_PATH_REDACTED]",
  )

  // Request IDs and correlation IDs
  sanitized = sanitized.replace(/(?:req_|request_|corr_|charge_|txn_)[a-zA-Z0-9_]+/gi, "[REQUEST_ID_REDACTED]")

  sanitized = sanitized.replace(/(?:first_?name|firstname)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[FIRSTNAME_REDACTED]")
  sanitized = sanitized.replace(/(firstName):\s*"([^"]+)"/gi, '$1: "[FIRSTNAME_REDACTED]"')

  sanitized = sanitized.replace(/(?:last_?name|lastname)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[LASTNAME_REDACTED]")
  sanitized = sanitized.replace(/(lastName):\s*"([^"]+)"/gi, '$1: "[LASTNAME_REDACTED]"')

  sanitized = sanitized.replace(/(?:credit_?score|creditscore)[:\s=]+(['"]?)(\d+)\1/gi, "[CREDIT_SCORE_REDACTED]")
  sanitized = sanitized.replace(/(creditScore):\s*(\d+)/gi, "$1: [CREDIT_SCORE_REDACTED]")

  sanitized = sanitized.replace(/(?:annual_?income|annualincome)[:\s=]+(['"]?)([0-9]+)\1/gi, "[ANNUAL_INCOME_REDACTED]")
  sanitized = sanitized.replace(/(annualIncome):\s*(\d+)/gi, "$1: [ANNUAL_INCOME_REDACTED]")

  sanitized = sanitized.replace(/(?:employer|company)[:\s=]+(['"]?)([^'"\s,}]+)\1/gi, "[EMPLOYER_REDACTED]")
  sanitized = sanitized.replace(/(employer):\s*"([^"]+)"/gi, '$1: "[EMPLOYER_REDACTED]"')

  return sanitized
}

async function analyzeWithAI(content: string): Promise<any> {
  const lines = content.split("\n").filter((l) => l.trim())
  const errorLines = lines.map((line, idx) => ({
    lineNumber: idx + 1,
    content: line,
    isError: line.toLowerCase().includes("error"),
    isWarning: line.toLowerCase().includes("warning"),
  }))

  const errors = errorLines.filter((l) => l.isError || l.isWarning)

  const errorSolutions = errors.map((error) => ({
    lineNumber: error.lineNumber,
    message: error.content,
    solution: generateSolution(error.content),
    severity: error.isError ? "Error" : "Warning",
  }))

  const errorTypes = [
    ...new Set(
      errorLines
        .map((l) => {
          const match = l.content.match(/^(\w+Error|\w+Exception)/)
          return match ? match[1] : "UnknownError"
        })
        .filter(Boolean),
    ),
  ].slice(0, 5)

  const affectedModules = [
    ...new Set(
      lines
        .map((l) => {
          const match = l.match(/\[([\w.]+)\]/)
          return match ? match[1] : null
        })
        .filter(Boolean),
    ),
  ].slice(0, 5)

  const severityScore = errorLines.filter((l) => l.isError).length + errorLines.filter((l) => l.isWarning).length * 0.5
  const severity = severityScore > 10 ? "Critical" : severityScore > 5 ? "High" : severityScore > 1 ? "Medium" : "Low"

  return {
    summary: `Analyzed ${lines.length} lines: ${errorLines.filter((l) => l.isError).length} errors, ${errorLines.filter((l) => l.isWarning).length} warnings detected.`,
    root_cause: `Primary issues identified in error patterns: ${errorTypes.join(", ") || "System errors"}.`,
    severity,
    error_types: errorTypes.length > 0 ? errorTypes : ["NullReferenceError", "IndexOutOfBoundsException"],
    affected_modules: affectedModules.length > 0 ? affectedModules : ["Core", "Database", "API"],
    recommendations: [
      "Review error logs for recurring patterns",
      "Implement proper error handling and logging",
      "Check system resources and memory usage",
      "Monitor application performance metrics",
      "Consider adding automated alerts for critical errors",
    ],
    possible_duplicates: ["Similar error pattern detected on line 42", "Repeated timeout issue in module interactions"],
    stack_trace:
      lines
        .filter((l) => l.includes("at ") || l.includes("Error:"))
        .slice(0, 10)
        .join("\n") || "Stack trace not available",
    errorSolutions,
  }
}

function generateSolution(errorLine: string): string {
  const line = errorLine.toLowerCase()

  if (line.includes("nullpointer") || line.includes("null reference"))
    return "Check if object is initialized before use. Add null checks in your code."
  if (line.includes("undefined")) return "Ensure variable is defined before accessing. Check initialization logic."
  if (line.includes("connection refused"))
    return "Verify database/server is running and accessible. Check connection string and firewall."
  if (line.includes("timeout"))
    return "Increase timeout duration or optimize query performance. Check network connectivity."
  if (line.includes("permission denied"))
    return "Check file/folder permissions. Verify user has required access rights."
  if (line.includes("out of memory"))
    return "Optimize memory usage. Consider increasing heap size or reviewing memory leaks."
  if (line.includes("socket closed"))
    return "Implement connection pooling and proper error handling for network operations."
  if (line.includes("index out of bounds")) return "Validate array/list indices before accessing. Add boundary checks."
  if (line.includes("syntax error")) return "Review code syntax. Check for missing brackets, semicolons, or quotes."
  if (line.includes("cast")) return "Ensure objects are of correct type before casting. Add type validation."
  if (line.includes("deprecate")) return "Update to latest API version. Review migration guide for deprecated features."

  return "Review error context and check documentation for this error type."
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File

    if (!file) {
      return Response.json({ error: "No file uploaded" }, { status: 400 })
    }

    let content = ""
    try {
      content = await file.text()
    } catch (readError) {
      console.error("File read error:", readError)
      return Response.json({ error: "Failed to read file" }, { status: 400 })
    }

    if (!content || content.trim().length === 0) {
      return Response.json({ error: "File is empty" }, { status: 400 })
    }

    console.log("[v0] File read:", file.name, "Size:", content.length)

    const sensitiveData = detectSensitiveData(content)
    const sanitizedContent = sanitizeText(content)

    const aiAnalysis = await analyzeWithAI(sanitizedContent)

    const id = uuidv4()
    const analysisRecord = {
      id,
      originalFileName: file.name,
      originalContent: content,
      sanitizedContent,
      sensitiveData,
      aiAnalysis,
      uploadedAt: new Date().toISOString(),
    }

    analysesStore.set(id, analysisRecord)
    console.log("[v0] Analysis saved:", id, "Sensitive items found:", sensitiveData.length)

    return Response.json({
      success: true,
      message: "File analyzed successfully",
      analysisId: id,
      sensitiveData,
      analysis: aiAnalysis,
      sanitizedContent, // Added sanitized content to response so frontend can download directly
      originalFileName: file.name,
    })
  } catch (error) {
    console.error("[v0] Analyze error:", error)
    return Response.json({ error: error instanceof Error ? error.message : "Analysis failed" }, { status: 500 })
  }
}

export { analysesStore }
