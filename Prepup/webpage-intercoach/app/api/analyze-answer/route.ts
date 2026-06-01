import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

export async function POST(req: Request) {
  try {
    const { question, answer } = await req.json();

    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-pro",
        generationConfig: {
            responseMimeType: "application/json"
        }
    });

    const prompt = `
      You are an interview coach for a student from a rural background.
      The question was: "${question}".
      The student might answer in Broken English, Hinglish, or Gujarati mixed with English.

      1. If they speak Gujarati/Hindi, acknowledge it but encourage them to try English phrases.
      2. Analyze their confidence based on pauses and filler words (um, uh).
      3. Give feedback in simple, easy-to-understand English.

      Please evaluate the answer on:
      1. Relevance to the question.
      2. Clarity and communication style.
      3. Technical accuracy (if applicable).
      4. Suggestions for improvement.

      Provide the feedback in a concise JSON format with keys: 'rating' (1-10), 'feedback' (string), and 'betterAnswer' (string).
    `;

    const result = await model.generateContent(prompt + `\nThe candidate answered: "${answer}"`);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json(JSON.parse(text));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to analyze answer" }, { status: 500 });
  }
}
