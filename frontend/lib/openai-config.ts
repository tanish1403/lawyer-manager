import { createOpenAI } from "@ai-sdk/openai";

// Create a custom OpenAI provider instance with your settings
export const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL, // Optional: in case you need to use a custom endpoint
  compatibility: "strict", // strict mode when using the OpenAI API directly
});

// Default model for document processing
export const defaultDocumentModel = "gpt-4o";
