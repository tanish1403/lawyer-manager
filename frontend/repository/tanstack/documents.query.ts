import {
  getDocumentPreviewAPI,
  getDocumentStatsAPI,
} from "@/repository/api/resources/documents.api";

// Fetch document preview URL
export const getDocumentPreviewQuery = (documentId: number | null) => ({
  queryKey: ["documentPreview", documentId],
  queryFn: async () => {
    if (!documentId) return null;

    const url = await getDocumentPreviewAPI(documentId);
    return url;
  },
  enabled: !!documentId, // Only run the query if documentId is provided
});

// Fetch document stats for the dashboard
export const getDocumentStatsQuery = () => ({
  queryKey: ["documentStats"],
  queryFn: async () => {
    return await getDocumentStatsAPI();
  },
});
