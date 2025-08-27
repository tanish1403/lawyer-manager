import { resourceAPI } from "@/repository/api/common";

export type GetDocumentPreviewAPIFn = (documentId: number) => Promise<string>;

export const getDocumentPreviewAPI: GetDocumentPreviewAPIFn = async (
  documentId: number
) => {
  try {
    const response = await resourceAPI.get(`/documents/${documentId}/preview`);
    return response.data.url;
  } catch (error) {
    console.error("Error fetching document preview:", error);
    throw error;
  }
};

export interface DocumentStats {
  totalDocuments: number;
  storageUsed: number;
  totalStorage: number;
  signatures: {
    total: number;
    signed: number;
    pending: number;
  };
  documentTypes: {
    pdf: number;
    word: number;
    images: number;
    others: number;
  };
  caseCount: number;
}

export type GetDocumentStatsAPIFn = () => Promise<DocumentStats>;

export const getDocumentStatsAPI: GetDocumentStatsAPIFn = async () => {
  try {
    const response = await resourceAPI.get("/documents/stats");
    return response.data;
  } catch (error) {
    console.error("Error fetching document stats:", error);
    throw error;
  }
};
