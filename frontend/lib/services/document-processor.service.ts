import { generateText } from "ai";
import { openai, defaultDocumentModel } from "@/lib/openai-config";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3Client from "@/lib/s3-client";
import { getTextExtractor } from "office-text-extractor";
import mammoth from "mammoth";

interface DocumentMetadata {
  fullText: string; // Store all extracted text for maximum searchability
  extractedText?: string;
  summary: string;
  keywords: string[];
  documentType: string;
  analyzedAt: string;
  confidence: number;
  entities?: {
    people?: string[];
    organizations?: string[];
    locations?: string[];
    dates?: string[];
    monetaryValues?: string[];
  };
  caseRelevance?: string;
  legalConcepts?: string[];
}

export async function processDocument(
  documentUrl: string,
  documentType: string,
  documentExtension?: string
): Promise<DocumentMetadata> {
  try {
    // Step 1: Extract the key from the S3 URL
    const bucketName = process.env.S3_BUCKET_NAME || "";
    const urlObj = new URL(documentUrl);
    const s3Key = urlObj.pathname.substring(1); // Remove leading slash

    // Extract filename from the S3 key
    const filename = s3Key.split("/").pop() || "document.pdf";

    // Download the document directly using S3 client
    const getObjectCommand = new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    });

    const response = await s3Client.send(getObjectCommand);

    // Get the content type (MIME type) from the response
    const contentType =
      response.ContentType || getMimeTypeFromFilename(filename);

    // Create a Buffer from the response data
    const chunks = [];
    // @ts-expect-error - response.Body is a ReadableStream
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);

    // Determine processing approach based on MIME type
    const fileExt = (
      documentExtension ||
      filename.split(".").pop() ||
      "unknown"
    ).toLowerCase();
    const processingType = getProcessingType(contentType, fileExt);
    console.log(
      `Content type: ${contentType}, Processing type: ${processingType}`
    );

    // Step 2: Modified prompt to be more versatile for different content types
    const promptContext = `
    You are an expert content analyzer. I need you to analyze this file and provide appropriate information based on what you see.
    
    Document type: ${documentType}
    File extension: ${documentExtension || "unknown"}
    Processing type: ${processingType}
    
    Please provide the following information:
    
    1. FULL_TEXT: If this is a document with text, extract and output ALL text content. If this is an image without text, describe what you see in the image in detail.
    2. SUMMARY: A concise summary (max 200 words) of the content
    3. KEYWORDS: Important keywords (up to 15) relevant to the content
    4. LEGAL_CONCEPTS: If relevant, note any legal concepts present
    5. ENTITIES: People, organizations, locations, dates, monetary values mentioned
    6. CASE_RELEVANCE: If relevant, assess the potential relevance to a legal case
    
    Format your response with clear section headers like "FULL_TEXT:", "SUMMARY:", etc.
    `;

    // Step 3: Different approach based on file type
    let analysisResult = "";

    // First try to handle specific formats
    let extractedText = "";

    // If it's a PDF file, use OpenAI's native PDF support directly
    if (processingType === "pdf") {
      // Direct PDF processing - OpenAI supports PDF natively
      console.log(
        `Processing PDF file using OpenAI's native PDF support: ${filename}`
      );
      const { text: pdfResult } = await generateText({
        model: openai.responses(defaultDocumentModel),
        messages: [
          {
            role: "user",
            content: [
              { type: "text" as const, text: promptContext },
              {
                type: "file" as const,
                data: buffer,
                mimeType: "application/pdf",
                filename: filename,
              },
            ],
          },
        ],
      });
      analysisResult = pdfResult;
    } else {
      // Continue with the existing flow for non-PDF files

      // First, try to use mammoth package for DOCX files
      if (fileExt === "docx") {
        try {
          console.log("Attempting to extract text from DOCX using mammoth...");

          // Use the mammoth package to extract text
          const result = await mammoth.extractRawText({ buffer });
          if (result.value && result.value.length > 20) {
            extractedText = result.value;
            console.log(
              `Successfully extracted ${extractedText.length} characters from DOCX with mammoth`
            );
          }
        } catch (docxError) {
          console.error(`DOCX extraction error: ${docxError}`);
          // If mammoth extraction fails, we'll fall back to office-text-extractor
        }
      }

      // If docx direct extraction failed or for other formats, try office-text-extractor
      if (
        !extractedText &&
        ["structured-text", "plain-text"].includes(processingType)
      ) {
        try {
          console.log(
            `Attempting to extract text with office-text-extractor...`
          );
          const extractor = getTextExtractor();
          extractedText = await extractor.extractText({
            input: buffer,
            type: "buffer",
          });
          console.log(
            `Successfully extracted ${extractedText.length} characters of text`
          );
        } catch (error) {
          const extractionError = error as Error;
          console.error(`Text extraction failed: ${extractionError.message}`);

          // Special handling for CFB format (old .doc files)
          if (extractionError.message?.includes("application/x-cfb")) {
            console.log("Detected Compound File Binary format (old .doc file)");

            // Try to extract some text directly from the buffer
            try {
              // Read strings from the binary file (very basic approach)
              const textBuffers: string[] = [];
              let currentText = "";
              for (let i = 0; i < buffer.length; i++) {
                const byte = buffer[i];
                // Only collect printable ASCII characters and basic punctuation
                if ((byte >= 32 && byte <= 126) || byte === 10 || byte === 13) {
                  currentText += String.fromCharCode(byte);
                } else if (currentText.length > 20) {
                  // Only keep chunks that are likely actual text (at least 20 chars)
                  textBuffers.push(currentText);
                  currentText = "";
                } else {
                  currentText = "";
                }
              }

              // Join all extracted text chunks
              extractedText = textBuffers.join("\n\n");
              console.log(
                `Binary extraction yielded ${extractedText.length} characters`
              );
            } catch (binError) {
              console.error(`Binary extraction failed: ${binError}`);
              extractedText = "";
            }
          } else {
            extractedText = "";
          }
        }
      }

      // If text extraction succeeded and we have reasonable content, use a text-based approach
      if (extractedText && extractedText.length > 100) {
        console.log(
          `Using extracted text for analysis (${extractedText.length} chars)`
        );
        // Limit text size to avoid token limits
        const truncatedText = extractedText.substring(0, 15000);
        const { text: textResult } = await generateText({
          model: openai.responses(defaultDocumentModel),
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text" as const,
                  text: `${promptContext}\n\nHere is the extracted text content of the file:\n\n${truncatedText}${
                    extractedText.length > 15000
                      ? "\n\n[Text truncated due to length]"
                      : ""
                  }`,
                },
              ],
            },
          ],
        });
        analysisResult = textResult;
      } else {
        // Fall back to the original approach if text extraction failed or was insufficient
        switch (processingType) {
          case "image":
            // Image processing - OpenAI can analyze images directly
            console.log(`Processing image file: ${filename}`);

            // Generate a pre-signed URL for the image (similar to preview functionality)
            // Extract the key from the full S3 URL
            const imageUrlParts = new URL(documentUrl);
            const imageKey = imageUrlParts.pathname.substring(1); // Remove leading slash

            // Create a pre-signed URL that expires in 15 minutes
            const imageCommand = new GetObjectCommand({
              Bucket: bucketName,
              Key: imageKey,
            });

            // Generate a pre-signed URL for the image
            const presignedImageUrl = await getSignedUrl(
              s3Client,
              imageCommand,
              {
                expiresIn: 900, // 15 minutes
              }
            );

            console.log(
              `Generated pre-signed URL for image: ${presignedImageUrl}`
            );

            const { text: imageResult } = await generateText({
              model: openai.responses(defaultDocumentModel),
              messages: [
                {
                  role: "user",
                  content: [
                    {
                      type: "text" as const,
                      text:
                        promptContext +
                        "\n\nThis is an image file. Please extract any text visible in the image and analyze the image content.",
                    },
                    {
                      type: "image" as const,
                      image: presignedImageUrl,
                    },
                  ],
                },
              ],
            });
            analysisResult = imageResult;
            break;

          case "structured-text":
            // For text-based document formats that might contain structured content (like DOC, DOCX)
            console.log(`Processing structured text file: ${filename}`);
            const structuredPrompt = `${promptContext}
            
            This is a ${fileExt.toUpperCase()} file which I cannot convert to PDF for you.
            
            Based on your knowledge of ${fileExt.toUpperCase()} files:
            1. Try to infer the structure and content of this document based on the metadata.
            2. Consider that this is a legal document of type "${documentType}".
            3. Imagine what sections and content it might contain.
            4. Be specific about the type of information that might be found in this document.
            
            Filename: ${filename}
            File size: ${buffer.length} bytes
            `;

            // Sample file beginning if it's a text-based format
            let filePreview = "";
            if (["doc", "docx", "txt", "rtf"].includes(fileExt)) {
              try {
                // Extract some text-like content from the beginning of the file
                // This is a very basic attempt and won't work perfectly for all files,
                // but might provide some hints for the AI
                const previewSize = Math.min(buffer.length, 500);
                filePreview =
                  "\n\nFile beginning (raw bytes converted to text, may contain artifacts):\n";
                filePreview += buffer
                  .slice(0, previewSize)
                  .toString("utf8", 0, previewSize)
                  .replace(/[^\x20-\x7E\r\n]/g, "·"); // Replace non-printable chars
              } catch (e) {
                console.log("Couldn't extract preview from file:", e);
              }
            }

            const { text: structuredResult } = await generateText({
              model: openai.responses(defaultDocumentModel),
              messages: [
                {
                  role: "user",
                  content: [
                    {
                      type: "text" as const,
                      text: structuredPrompt + filePreview,
                    },
                  ],
                },
              ],
            });
            analysisResult = structuredResult;
            break;

          case "plain-text":
            // For plain text files - we can send the content directly
            console.log(`Processing plain text file: ${filename}`);
            try {
              const textContent = buffer.toString("utf8");
              const { text: textResult } = await generateText({
                model: openai.responses(defaultDocumentModel),
                messages: [
                  {
                    role: "user",
                    content: [
                      {
                        type: "text" as const,
                        text: `${promptContext}\n\nHere is the full text content of the file:\n\n${textContent.substring(
                          0,
                          10000
                        )}${
                          textContent.length > 10000
                            ? "\n\n[File truncated due to length]"
                            : ""
                        }`,
                      },
                    ],
                  },
                ],
              });
              analysisResult = textResult;
            } catch (e) {
              console.error("Error processing text file:", e);
              // Fall back to basic processing
              const { text: fallbackResult } = await generateText({
                model: openai.responses(defaultDocumentModel),
                messages: [
                  {
                    role: "user",
                    content: [
                      {
                        type: "text" as const,
                        text: `${promptContext}\n\nThis is a text file, but I couldn't extract the content properly. Please provide a generic analysis for a text document related to ${documentType}.`,
                      },
                    ],
                  },
                ],
              });
              analysisResult = fallbackResult;
            }
            break;

          default:
            // For unknown/unsupported file types
            console.log(`Processing unknown file type: ${fileExt}`);
            const { text: unknownResult } = await generateText({
              model: openai.responses(defaultDocumentModel),
              messages: [
                {
                  role: "user",
                  content: [
                    {
                      type: "text" as const,
                      text: `${promptContext}\n\nThis is a ${fileExt} file which I cannot process directly. The filename is ${filename} and the file size is ${buffer.length} bytes. Please provide a generic analysis for a document of type "${documentType}" and extension "${fileExt}".`,
                    },
                  ],
                },
              ],
            });
            analysisResult = unknownResult;
            break;
        }
      }
    }

    // Step 4: Simplified parsing that prioritizes full text
    const metadata = parseAnalysisResult(analysisResult);

    // Set confidence based on processing type and whether text extraction succeeded
    const baseConfidenceLevel = {
      pdf: 0.9,
      image: 0.7,
      "structured-text": 0.6,
      "plain-text": 0.8,
      unknown: 0.4,
    };

    // Increase confidence if we successfully extracted text
    const confidenceBoost =
      extractedText && extractedText.length > 100 ? 0.2 : 0;
    const finalConfidence = Math.min(
      0.95,
      (baseConfidenceLevel[processingType] || 0.5) + confidenceBoost
    );

    return {
      fullText:
        metadata.fullText || metadata.extractedText || extractedText || "",
      extractedText: metadata.extractedText || extractedText || "",
      summary: metadata.summary || "",
      keywords: metadata.keywords || [],
      documentType,
      analyzedAt: new Date().toISOString(),
      confidence: finalConfidence,
      entities: metadata.entities,
      caseRelevance: metadata.caseRelevance,
      legalConcepts: metadata.legalConcepts,
    };
  } catch (error) {
    console.error("Error processing document:", error);

    // Return basic metadata if analysis fails
    return {
      fullText: "",
      extractedText: "",
      summary: "Document analysis failed",
      keywords: [],
      documentType,
      analyzedAt: new Date().toISOString(),
      confidence: 0,
    };
  }
}

// Helper function to determine the appropriate processing type based on MIME type
function getProcessingType(
  mimeType: string,
  fallbackExtension?: string
): "pdf" | "image" | "structured-text" | "plain-text" | "unknown" {
  // Normalize MIME type to lowercase
  const mime = mimeType.toLowerCase();

  // PDF documents
  if (mime === "application/pdf") {
    return "pdf";
  }

  // Image file types
  if (mime.startsWith("image/")) {
    return "image";
  }

  // Structured text formats (doc, docx, etc.)
  if (
    [
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/rtf",
      "application/vnd.oasis.opendocument.text",
      "application/vnd.apple.pages",
    ].includes(mime)
  ) {
    return "structured-text";
  }

  // Plain text formats
  if (
    [
      "text/plain",
      "text/markdown",
      "text/html",
      "text/xml",
      "application/json",
      "text/csv",
    ].includes(mime)
  ) {
    return "plain-text";
  }

  // Fall back to extension-based detection if MIME type is generic or missing
  if (mime === "application/octet-stream" && fallbackExtension) {
    // Map file extensions to processing types (simplified version of old logic)
    const extMap: Record<
      string,
      "pdf" | "image" | "structured-text" | "plain-text"
    > = {
      pdf: "pdf",
      jpg: "image",
      jpeg: "image",
      png: "image",
      gif: "image",
      webp: "image",
      tiff: "image",
      tif: "image",
      bmp: "image",
      doc: "structured-text",
      docx: "structured-text",
      rtf: "structured-text",
      odt: "structured-text",
      pages: "structured-text",
      txt: "plain-text",
      md: "plain-text",
      html: "plain-text",
      htm: "plain-text",
      xml: "plain-text",
      json: "plain-text",
      csv: "plain-text",
    };

    return extMap[fallbackExtension] || "unknown";
  }

  // Default for unknown types
  return "unknown";
}

// Helper function to guess MIME type from filename if not provided by S3
function getMimeTypeFromFilename(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";

  const mimeMap: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    bmp: "image/bmp",
    tiff: "image/tiff",
    tif: "image/tiff",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    rtf: "application/rtf",
    odt: "application/vnd.oasis.opendocument.text",
    txt: "text/plain",
    md: "text/markdown",
    html: "text/html",
    htm: "text/html",
    xml: "text/xml",
    json: "application/json",
    csv: "text/csv",
  };

  return mimeMap[ext] || "application/octet-stream";
}

// Modified parseAnalysisResult function to handle image descriptions better
function parseAnalysisResult(analysisText: string): Partial<DocumentMetadata> {
  try {
    // Extract full text - this is our priority for search
    const fullTextMatch = analysisText.match(
      /FULL_TEXT:?\s*([^#]+?)\s*(?:SUMMARY:|$)/is
    );
    const extractedTextMatch = analysisText.match(
      /(?:text content from the document|extracted text|content description):?\s*([^#]+?)\s*(?:SUMMARY:|summary:|$)/is
    );

    // Prioritize full text but fall back to other text fields
    const fullText = fullTextMatch ? fullTextMatch[1].trim() : "";
    const extractedText = extractedTextMatch
      ? extractedTextMatch[1].trim()
      : "";

    // If we couldn't extract text properly, use the entire analysis result
    const finalText = fullText || extractedText || analysisText;

    // Extract the remaining structured data if available
    const summaryMatch = analysisText.match(
      /SUMMARY:?\s*([^#]+?)\s*(?:KEYWORDS:|keywords:|$)/is
    );
    const summary = summaryMatch ? summaryMatch[1].trim() : "";

    // Extract keywords
    const keywordsMatch = analysisText.match(
      /KEYWORDS:?\s*([^#]+?)\s*(?:LEGAL_CONCEPTS:|legal concepts:|$)/is
    );
    let keywords: string[] = [];
    if (keywordsMatch) {
      keywords = keywordsMatch[1]
        .split(/,|\n/)
        .map((k: string) => k.trim())
        .filter(Boolean);
    }

    // Extract legal concepts
    const conceptsMatch = analysisText.match(
      /(?:LEGAL_CONCEPTS|legal concepts):?\s*([^#]+?)\s*(?:ENTITIES:|entities:|$)/is
    );
    let legalConcepts: string[] = [];
    if (conceptsMatch) {
      legalConcepts = conceptsMatch[1]
        .split(/,|\n/)
        .map((c: string) => c.trim())
        .filter(Boolean);
    }

    // Extract entities more carefully - don't include introductory text as entity names
    const peopleMatch = analysisText.match(
      /people:?\s*([^#]+?)\s*(?:organizations|$)/i
    );
    let people: string[] = [];
    if (peopleMatch) {
      // Filter out long phrases that are likely explanations, not entity names
      people = peopleMatch[1]
        .split(/,|\n/)
        .map((p: string) => p.trim())
        .filter(
          (p) => p && p.length < 50 && !p.toLowerCase().includes("if you have")
        )
        .filter(Boolean);
    }

    const organizationsMatch = analysisText.match(
      /organizations:?\s*([^#]+?)\s*(?:locations|$)/i
    );
    const organizations = organizationsMatch
      ? organizationsMatch[1]
          .split(/,|\n/)
          .map((o: string) => o.trim())
          .filter(Boolean)
      : [];

    const locationsMatch = analysisText.match(
      /locations:?\s*([^#]+?)\s*(?:dates|$)/i
    );
    const locations = locationsMatch
      ? locationsMatch[1]
          .split(/,|\n/)
          .map((l: string) => l.trim())
          .filter(Boolean)
      : [];

    // Extract case relevance
    const relevanceMatch = analysisText.match(
      /(?:CASE_RELEVANCE|relevance to a legal case):?\s*([^#]+)$/i
    );
    const caseRelevance = relevanceMatch ? relevanceMatch[1].trim() : "";

    return {
      fullText: finalText,
      extractedText,
      summary,
      keywords,
      legalConcepts,
      entities: {
        people,
        organizations,
        locations,
      },
      caseRelevance,
    };
  } catch (error) {
    console.error("Error parsing analysis result:", error);
    // If parsing fails, just return the full text for searchability
    return {
      fullText: analysisText,
      extractedText: analysisText,
      summary: "Analysis parsing failed",
      keywords: [],
    };
  }
}
