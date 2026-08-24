const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const puppeteer = require("puppeteer")

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})

const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `Generate an interview report for a candidate with the following details:
Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}

You MUST respond with a JSON object using EXACTLY this structure and these field names (do not use any other field names):
{
  "matchScore": <number 0-100>,
  "technicalQuestions": [{ "question": "...", "intention": "...", "answer": "..." }],
  "behavioralQuestions": [{ "question": "...", "intention": "...", "answer": "..." }],
  "skillGaps": [{ "skill": "...", "severity": "low" | "medium" | "high" }],
  "preparationPlan": [{ "day": <number>, "focus": "...", "tasks": ["..."] }],
  "title": "..."
}

Each item inside technicalQuestions, behavioralQuestions, skillGaps, and preparationPlan MUST be a JSON object with the exact keys shown above, NOT a flat string or array of strings. Generate at least 4 technical questions, 3 behavioral questions, and a 5-7 day preparation plan. Do not leave any array empty.
`

    let lastError = null

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: "object",
                        properties: {
                            matchScore: { type: "number" },
                            technicalQuestions: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        question: { type: "string" },
                                        intention: { type: "string" },
                                        answer: { type: "string" }
                                    },
                                    required: ["question", "intention", "answer"]
                                }
                            },
                            behavioralQuestions: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        question: { type: "string" },
                                        intention: { type: "string" },
                                        answer: { type: "string" }
                                    },
                                    required: ["question", "intention", "answer"]
                                }
                            },
                            skillGaps: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        skill: { type: "string" },
                                        severity: { type: "string", enum: ["low", "medium", "high"] }
                                    },
                                    required: ["skill", "severity"]
                                }
                            },
                            preparationPlan: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        day: { type: "number" },
                                        focus: { type: "string" },
                                        tasks: { type: "array", items: { type: "string" } }
                                    },
                                    required: ["day", "focus", "tasks"]
                                }
                            },
                            title: { type: "string" }
                        },
                        required: ["matchScore", "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan", "title"]
                    },
                }
            })

            const parsed = JSON.parse(response.text)
            const validated = interviewReportSchema.safeParse(parsed)

            if (validated.success) {
                return validated.data
            }

            console.log(`Attempt ${attempt + 1} failed schema validation:`, validated.error.message)
            lastError = validated.error

        } catch (err) {
            lastError = err
        }
    }

    throw new Error("AI failed to generate a properly structured report after multiple attempts: " + lastError)
}

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    })
    
    try {
        const page = await browser.newPage()
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })

        const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "10mm",
                bottom: "10mm",
                left: "12mm",
                right: "12mm"
            }
        })

        return pdfBuffer
    } finally {
        await browser.close()
    }
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using puppeteer")
    })

    const prompt = `Generate resume for a candidate with the following details:
Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}

You are an elite Executive Tech Resume Strategist.
Generate a high-converting, ATS-compliant exactly ONE-PAGE or compact TWO-PAGE resume in clean HTML format.

Return ONLY a valid JSON object with a single root key "html":
{
  "html": "<!DOCTYPE html><html>...</html>"
}

### CRITICAL CONTENT RULES:
1. Human-Centric & Action-Driven:
   - Use dynamic action verbs (Engineered, Architected, Optimized, Deployed).
   - Follow Google's X-Y-Z formula: Accomplished [X] measured by [Y], by doing [Z].
   - Avoid generic AI buzzwords. Keep sentences concise, punchy, and technical.
2. ATS Alignment:
   - Match keywords from the target job description.
   - Standard headers: Professional Summary, Technical Skills, Work Experience, Key Projects, Education, Certifications.
3. Content Density:
   - Keep bullet points to 2-3 lines max per project/job so it fits seamlessly on 1 page without extra gaps.

### STRICT HTML & CSS SPECIFICATIONS:
Inside the <style> tag of the generated HTML:
- Document Specs:
  * html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  * * { box-sizing: border-box; }
- Layout:
  * display: block; natural flow (NO min-height, NO height: 100%, NO flex stretch).
  * DO NOT use page-break-inside: avoid; (this causes large blank gaps).
  * Margins & Spacing:
    - section { margin-bottom: 8px; }
    - h1 { font-size: 16pt; margin: 0 0 2px 0; color: #0f172a; }
    - h2 { font-size: 11pt; margin: 6px 0 4px 0; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; text-transform: uppercase; letter-spacing: 0.5px; }
    - h3 { font-size: 9.5pt; margin: 0; color: #1e293b; font-weight: 600; }
    - p, li { font-size: 8.5pt; line-height: 1.35; margin: 0; color: #334155; }
    - ul { margin: 2px 0 6px 16px; padding: 0; }
    - li { margin-bottom: 2px; }
- Self-Contained: All CSS must be inside <style> without external assets.
`

    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(resumePdfSchema),
        }
    })

    const jsonContent = JSON.parse(response.text)
    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)

    return pdfBuffer
}

module.exports = { generateInterviewReport, generateResumePdf }