import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ✅ Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

interface AnalysisResult {
  candidateName: string;
  matchPercentage: number;
  keySkillsPresent: string[];
  missingSkills: string[];
  notes: string;
  fileName: string;
}

async function parseFile(filePath: string, fileName: string): Promise<string> {
  try {
    const fileBuffer = fs.readFileSync(filePath);

    if (fileName.toLowerCase().endsWith(".pdf")) {
      const data = await pdfParse(fileBuffer);
      return data.text;
    } else if (fileName.toLowerCase().endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      return result.value;
    }

    throw new Error("Unsupported file type");
  } catch (error) {
    console.error(`Error parsing ${fileName}:`, error);
    throw new Error(`Failed to parse ${fileName}`);
  }
}

async function analyzeResume(
  jobDescription: string,
  resumeText: string,
  fileName: string
): Promise<AnalysisResult> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    // or use gemini-1.5-pro if you want higher quality but slower response


    const prompt = `
You are an expert HR recruiter analyzing resumes against job descriptions. 
Always respond with valid JSON only.

Job Description:
${jobDescription}

Resume:
${resumeText}

Return strictly in this JSON format:
{
  "candidateName": "Extracted full name (or use file name if missing)",
  "matchPercentage": 0-100,
  "keySkillsPresent": ["..."],
  "missingSkills": ["..."],
  "notes": "Short summary max 150 words"
}`;

    const result = await model.generateContent(prompt);
    let text = result.response.text();
    text = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .replace(/^\s*`+|\s*`+$/g, "") // remove stray backticks
      .trim();


    // ✅ Parse Gemini’s JSON output
    let analysis: AnalysisResult;
    try {
      analysis = JSON.parse(text);
    } catch (e) {
      console.error("Invalid JSON from Gemini:", text);
      throw e; // will fall back to your error handler
    }
    analysis.fileName = fileName;
    analysis.matchPercentage = Math.max(
      0,
      Math.min(100, Number(analysis.matchPercentage) || 0)
    );

    if (!analysis.candidateName) {
      analysis.candidateName = fileName.replace(/\.[^/.]+$/, "");
    }

    return analysis;
  } catch (error) {
    console.error(`Error analyzing ${fileName}:`, error);
    return {
      candidateName: fileName.replace(/\.[^/.]+$/, ""),
      matchPercentage: 0,
      keySkillsPresent: [],
      missingSkills: ["Unable to analyze"],
      notes: "Error occurred during analysis. Please try again.",
      fileName,
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const jobDescription = formData.get("jobDescription") as string;
    const files = formData.getAll("files") as File[];

    if (!jobDescription || files.length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing job description or files" }),
        { status: 400 }
      );
    }

    if (files.length > 100) {
      return new Response(
        JSON.stringify({ error: "Too many files. Maximum 100 allowed." }),
        { status: 400 }
      );
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const tempDir = path.join(process.cwd(), "temp");

          if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
          }

          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const progress = ((i + 1) / files.length) * 100;

            const buffer = Buffer.from(await file.arrayBuffer());
            const tempPath = path.join(tempDir, file.name);
            fs.writeFileSync(tempPath, buffer);

            try {
              const resumeText = await parseFile(tempPath, file.name);
              const result = await analyzeResume(
                jobDescription,
                resumeText,
                file.name
              );

              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ progress, result })}\n\n`
                )
              );

              fs.unlinkSync(tempPath);
            } catch (error) {
              console.error(`Error processing ${file.name}:`, error);
              if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
            }
          }

          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("API error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500 }
    );
  }
}
