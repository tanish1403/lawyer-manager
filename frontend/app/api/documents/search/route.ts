import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

// Helper function to calculate Levenshtein distance for fuzzy matching
function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];

  // Initialize the matrix
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  // Fill in the matrix
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = a[j - 1] === b[i - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[b.length][a.length];
}

// Function to check if strings are similar enough (fuzzy match)
function isFuzzyMatch(text: string, query: string, threshold = 0.8): boolean {
  if (!text || !query) return false;

  // For very short queries, require higher precision
  if (query.length <= 3) {
    return text.toLowerCase().includes(query.toLowerCase());
  }

  // For exact matches
  if (text.toLowerCase().includes(query.toLowerCase())) {
    return true;
  }

  // For longer texts, check individual words for fuzzy matches
  const words = text.toLowerCase().split(/\s+/);
  const queryWords = query.toLowerCase().split(/\s+/);

  // Check each query word against each word in the text
  for (const queryWord of queryWords) {
    if (queryWord.length <= 2) continue; // Skip very short words

    for (const word of words) {
      if (word.length <= 2) continue; // Skip very short words

      // Calculate max allowed distance based on word length
      const maxLength = Math.max(queryWord.length, word.length);
      const maxDistance = Math.floor(maxLength * (1 - threshold));

      const distance = levenshteinDistance(queryWord, word);
      if (distance <= maxDistance) {
        return true;
      }
    }
  }

  return false;
}

// Legal terminology synonym map
// This can be expanded with more terms as needed
const legalSynonyms: Record<string, string[]> = {
  // Contract related
  agreement: ["contract", "covenant", "arrangement", "deal", "pact"],
  contract: ["agreement", "covenant", "arrangement", "deal", "pact"],
  clause: ["provision", "term", "stipulation", "condition"],
  breach: ["violation", "infringement", "contravention", "noncompliance"],
  obligation: ["duty", "responsibility", "commitment", "requirement"],

  // Court related
  court: ["tribunal", "judiciary", "forum", "bench"],
  judge: ["justice", "magistrate", "adjudicator"],
  trial: ["hearing", "proceeding", "litigation", "lawsuit"],
  plaintiff: ["claimant", "complainant", "petitioner"],
  defendant: ["respondent", "accused", "litigant"],
  verdict: ["judgment", "decision", "ruling", "finding"],

  // Compensation related
  compensation: [
    "damages",
    "restitution",
    "reparation",
    "indemnity",
    "reimbursement",
  ],
  damages: ["compensation", "restitution", "reparation", "indemnity"],

  // Property related
  property: ["asset", "real estate", "premises", "land", "possession"],
  deed: ["title", "conveyance", "instrument"],

  // Corporate related
  corporation: ["company", "firm", "business", "enterprise", "entity"],
  company: ["corporation", "firm", "business", "enterprise", "entity"],
  director: ["executive", "officer", "board member"],
  shareholder: ["stockholder", "investor", "owner"],

  // Common legal actions
  sue: ["litigate", "prosecute", "file suit", "take legal action"],
  appeal: ["challenge", "contest", "petition", "review"],
  settle: ["resolve", "compromise", "reconcile", "mediate"],
  negotiate: ["bargain", "discuss", "confer", "deliberate"],

  // Legal documents
  affidavit: ["declaration", "sworn statement", "testimony"],
  brief: ["memorandum", "legal document", "summary"],
  testimony: ["evidence", "statement", "deposition", "attestation"],
  deposition: ["testimony", "statement", "evidence", "witness account"],

  // Civil procedure
  discovery: ["disclosure", "investigation", "inquiry", "examination"],
  injunction: ["order", "decree", "restraint", "prohibition"],
  subpoena: ["summons", "writ", "court order"],

  // Criminal law
  felony: ["crime", "offense", "violation", "misconduct"],
  misdemeanor: ["offense", "violation", "infraction"],
  conviction: ["guilty verdict", "sentence", "judgment"],
  indictment: ["charge", "accusation", "arraignment"],

  // IP related
  copyright: ["intellectual property", "ip rights", "patent", "trademark"],
  patent: ["intellectual property", "ip rights", "copyright", "trademark"],
  trademark: ["brand", "logo", "mark", "intellectual property"],
};

// Function to find if a word has synonyms and return them
function getSynonyms(word: string): string[] {
  const normalizedWord = word.toLowerCase().trim();

  // Direct lookup
  if (normalizedWord in legalSynonyms) {
    return legalSynonyms[normalizedWord];
  }

  // Check if the word is a synonym of any key
  for (const [key, synonyms] of Object.entries(legalSynonyms)) {
    if (synonyms.includes(normalizedWord)) {
      return [key, ...synonyms.filter((s) => s !== normalizedWord)];
    }
  }

  return [];
}

// Function to check if text contains any synonyms of the query words
function containsSynonyms(text: string, query: string): boolean {
  if (!text || !query) return false;

  const textLower = text.toLowerCase();
  const queryWords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  for (const queryWord of queryWords) {
    const synonyms = getSynonyms(queryWord);

    for (const synonym of synonyms) {
      if (textLower.includes(synonym)) {
        return true;
      }
    }
  }

  return false;
}

// Combined function to check all matching strategies
function isMatch(text: string, query: string): boolean {
  if (!text || !query) return false;

  // Exact match
  if (text.toLowerCase().includes(query.toLowerCase())) {
    return true;
  }

  // Fuzzy match for typos
  if (isFuzzyMatch(text, query)) {
    return true;
  }

  // Synonym match for similar terms
  if (containsSynonyms(text, query)) {
    return true;
  }

  return false;
}

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get query parameters
    const url = new URL(req.url);
    const searchQuery = url.searchParams.get("q");
    const caseId = url.searchParams.get("caseId");

    if (!searchQuery || searchQuery.trim() === "") {
      return NextResponse.json([]);
    }

    // Get user organization through proper relationship chain (same as in /documents route)
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      select: { lawFirmId: true },
    });

    if (!lawyer) {
      return NextResponse.json(
        { error: "Lawyer profile not found" },
        { status: 404 }
      );
    }

    const lawFirm = await prisma.lawFirm.findUnique({
      where: { lawFirmId: lawyer.lawFirmId },
      select: { organizationId: true },
    });

    if (!lawFirm?.organizationId) {
      // If organization not found, fall back to law firm level search
      console.log(
        `Organization not found, falling back to law firm level search for law firm: ${lawyer.lawFirmId}`
      );

      // Get cases from this specific law firm instead of organization-wide
      const casesQuery = {
        OR: [
          {
            caseLawFirmRelations: {
              some: {
                lawFirmId: lawyer.lawFirmId,
              },
            },
          },
          {
            caseLawyerRelations: {
              some: {
                lawyer: {
                  lawFirmId: lawyer.lawFirmId,
                },
              },
            },
          },
        ],
      };

      // If a specific caseId is provided, add it to the query
      const fullCasesQuery =
        caseId && caseId !== "all"
          ? { AND: [{ caseId: Number(caseId) }, casesQuery] }
          : casesQuery;

      const cases = await prisma.case.findMany({
        where: fullCasesQuery,
        select: { caseId: true },
      });

      // If no cases exist, return an empty array
      if (cases.length === 0) {
        return NextResponse.json([]);
      }

      const caseIds = cases.map((c) => c.caseId);
      console.log(
        `Found ${
          caseIds.length
        } cases at law firm level for search: ${caseIds.join(", ")}`
      );

      // Normalize search query for more effective matching
      const normalizedQuery = searchQuery.toLowerCase().trim();

      // Fetch all documents that belong to these cases
      const documents = await prisma.document.findMany({
        where: {
          caseId: { in: caseIds },
        },
        include: {
          case: {
            select: {
              caseTitle: true,
              caseLawFirmRelations: {
                select: {
                  lawFirm: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      // Perform smart search on the documents using the AI-generated metadata
      const searchResults = documents.map((doc) => {
        // Calculate basic match score based on standard fields
        let score = 0;
        const matchReasons: string[] = [];

        // Basic text match on document fields (title/description match)
        if (doc.documentDesc && isMatch(doc.documentDesc, normalizedQuery)) {
          score += 5;
          matchReasons.push("Matched document description");
        }

        if (doc.documentType && isMatch(doc.documentType, normalizedQuery)) {
          score += 3;
          matchReasons.push("Matched document type");
        }

        // Advanced search using AI-extracted metadata
        if (doc.documentMetadata) {
          const metadata = doc.documentMetadata as any;

          // Search in extracted text (highest relevance)
          if (
            metadata.fullText &&
            isMatch(metadata.fullText, normalizedQuery)
          ) {
            score += 15; // Higher score for full text matches
            matchReasons.push("Found in document content");
          }

          // Search in summary
          if (metadata.summary && isMatch(metadata.summary, normalizedQuery)) {
            score += 8;
            matchReasons.push("Found in document summary");
          }

          // Search in keywords
          if (metadata.keywords && Array.isArray(metadata.keywords)) {
            const keywordMatch = metadata.keywords.some((keyword: string) =>
              isMatch(keyword, normalizedQuery)
            );
            if (keywordMatch) {
              score += 7;
              matchReasons.push("Matched document keyword");
            }
          }

          // Search in legal concepts
          if (metadata.legalConcepts && Array.isArray(metadata.legalConcepts)) {
            const conceptMatch = metadata.legalConcepts.some(
              (concept: string) => isMatch(concept, normalizedQuery)
            );
            if (conceptMatch) {
              score += 6;
              matchReasons.push("Matched legal concept");
            }
          }

          // Search in entities
          if (metadata.entities) {
            const entities = metadata.entities;

            // Check people
            if (entities.people && Array.isArray(entities.people)) {
              const peopleMatch = entities.people.some((person: string) =>
                isMatch(person, normalizedQuery)
              );
              if (peopleMatch) {
                score += 5;
                matchReasons.push("Matched person mentioned in document");
              }
            }

            // Check organizations
            if (
              entities.organizations &&
              Array.isArray(entities.organizations)
            ) {
              const orgMatch = entities.organizations.some((org: string) =>
                isMatch(org, normalizedQuery)
              );
              if (orgMatch) {
                score += 5;
                matchReasons.push("Matched organization mentioned in document");
              }
            }

            // Check locations
            if (entities.locations && Array.isArray(entities.locations)) {
              const locationMatch = entities.locations.some(
                (location: string) => isMatch(location, normalizedQuery)
              );
              if (locationMatch) {
                score += 4;
                matchReasons.push("Matched location mentioned in document");
              }
            }

            // Check dates
            if (entities.dates && Array.isArray(entities.dates)) {
              const dateMatch = entities.dates.some((date: string) =>
                isMatch(date, normalizedQuery)
              );
              if (dateMatch) {
                score += 3;
                matchReasons.push("Matched date mentioned in document");
              }
            }
          }
        }

        // Prepare the document object with additional metadata for the frontend
        const result = {
          ...doc,
          score,
          matchReasons,
          caseTitle: doc.case?.caseTitle,
          lawFirmName: doc.case?.caseLawFirmRelations?.[0]?.lawFirm?.name,
        };

        // Remove the full case object to avoid sending unnecessary data
        const resultWithoutCase = { ...result };
        delete (resultWithoutCase as any).case;

        return resultWithoutCase;
      });

      // Filter out documents with no matches and sort by relevance score
      const relevantResults = searchResults
        .filter((doc) => doc.score > 0)
        .sort((a, b) => b.score - a.score);

      return NextResponse.json(relevantResults);
    }

    // Find all cases in the organization
    const lawFirmsInOrg = await prisma.lawFirm.findMany({
      where: { organizationId: lawFirm.organizationId },
      select: { lawFirmId: true },
    });

    const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);

    // Get all cases in these law firms
    const casesQuery = {
      OR: [
        {
          caseLawFirmRelations: {
            some: {
              lawFirmId: { in: lawFirmIds },
            },
          },
        },
        {
          caseLawyerRelations: {
            some: {
              lawyer: {
                lawFirmId: { in: lawFirmIds },
              },
            },
          },
        },
      ],
    };

    // If a specific caseId is provided, add it to the query
    const fullCasesQuery =
      caseId && caseId !== "all"
        ? { AND: [{ caseId: Number(caseId) }, casesQuery] }
        : casesQuery;

    const cases = await prisma.case.findMany({
      where: fullCasesQuery,
      select: { caseId: true },
    });

    // If no cases exist, return an empty array
    if (cases.length === 0) {
      return NextResponse.json([]);
    }

    const caseIds = cases.map((c) => c.caseId);

    // Normalize search query for more effective matching
    const normalizedQuery = searchQuery.toLowerCase().trim();

    // Fetch all documents that belong to these cases
    const documents = await prisma.document.findMany({
      where: {
        caseId: { in: caseIds },
      },
      include: {
        case: {
          select: {
            caseTitle: true,
            caseLawFirmRelations: {
              select: {
                lawFirm: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Perform smart search on the documents using the AI-generated metadata
    const searchResults = documents.map((doc) => {
      // Calculate basic match score based on standard fields
      let score = 0;
      const matchReasons: string[] = [];

      // Basic text match on document fields (title/description match)
      if (doc.documentDesc && isMatch(doc.documentDesc, normalizedQuery)) {
        score += 5;
        matchReasons.push("Matched document description");
      }

      if (doc.documentType && isMatch(doc.documentType, normalizedQuery)) {
        score += 3;
        matchReasons.push("Matched document type");
      }

      // Advanced search using AI-extracted metadata
      if (doc.documentMetadata) {
        const metadata = doc.documentMetadata as any;

        // Search in extracted text (highest relevance)
        if (metadata.fullText && isMatch(metadata.fullText, normalizedQuery)) {
          score += 15; // Higher score for full text matches
          matchReasons.push("Found in document content");
        }

        // Search in summary
        if (metadata.summary && isMatch(metadata.summary, normalizedQuery)) {
          score += 8;
          matchReasons.push("Found in document summary");
        }

        // Search in keywords
        if (metadata.keywords && Array.isArray(metadata.keywords)) {
          const keywordMatch = metadata.keywords.some((keyword: string) =>
            isMatch(keyword, normalizedQuery)
          );
          if (keywordMatch) {
            score += 7;
            matchReasons.push("Matched document keyword");
          }
        }

        // Search in legal concepts
        if (metadata.legalConcepts && Array.isArray(metadata.legalConcepts)) {
          const conceptMatch = metadata.legalConcepts.some((concept: string) =>
            isMatch(concept, normalizedQuery)
          );
          if (conceptMatch) {
            score += 6;
            matchReasons.push("Matched legal concept");
          }
        }

        // Search in entities
        if (metadata.entities) {
          const entities = metadata.entities;

          // Check people
          if (entities.people && Array.isArray(entities.people)) {
            const peopleMatch = entities.people.some((person: string) =>
              isMatch(person, normalizedQuery)
            );
            if (peopleMatch) {
              score += 5;
              matchReasons.push("Matched person mentioned in document");
            }
          }

          // Check organizations
          if (entities.organizations && Array.isArray(entities.organizations)) {
            const orgMatch = entities.organizations.some((org: string) =>
              isMatch(org, normalizedQuery)
            );
            if (orgMatch) {
              score += 5;
              matchReasons.push("Matched organization mentioned in document");
            }
          }

          // Check locations
          if (entities.locations && Array.isArray(entities.locations)) {
            const locationMatch = entities.locations.some((location: string) =>
              isMatch(location, normalizedQuery)
            );
            if (locationMatch) {
              score += 4;
              matchReasons.push("Matched location mentioned in document");
            }
          }

          // Check dates
          if (entities.dates && Array.isArray(entities.dates)) {
            const dateMatch = entities.dates.some((date: string) =>
              isMatch(date, normalizedQuery)
            );
            if (dateMatch) {
              score += 3;
              matchReasons.push("Matched date mentioned in document");
            }
          }
        }
      }

      // Prepare the document object with additional metadata for the frontend
      const result = {
        ...doc,
        score,
        matchReasons,
        caseTitle: doc.case?.caseTitle,
        lawFirmName: doc.case?.caseLawFirmRelations?.[0]?.lawFirm?.name,
      };

      // Remove the full case object to avoid sending unnecessary data
      const resultWithoutCase = { ...result };
      delete (resultWithoutCase as any).case;

      return resultWithoutCase;
    });

    // Filter out documents with no matches and sort by relevance score
    const relevantResults = searchResults
      .filter((doc) => doc.score > 0)
      .sort((a, b) => b.score - a.score);

    return NextResponse.json(relevantResults);
  } catch (error) {
    console.error("Error in document search:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during search" },
      { status: 500 }
    );
  }
}
