// components/document-preview-dialog.tsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Bot,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getDocumentPreviewQuery } from "@/repository/tanstack/documents.query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "./scroll-bar";

interface DocumentPreviewDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  document: {
    documentId: number;
    documentDesc: string;
    documentExtension: string;
    documentType: string;
    caseId?: number;
    caseTitle?: string;
    lawFirmName?: string;
    caseInfo?: any;
    documentMetadata?: any;
  } | null;
}

export function DocumentPreviewDialog({
  isOpen,
  onOpenChange,
  document,
}: DocumentPreviewDialogProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showAiMetadata, setShowAiMetadata] = useState(false);

  // Check if AI metadata is available
  const hasAiMetadata =
    document?.documentMetadata &&
    (document.documentMetadata.summary ||
      document.documentMetadata.keywords ||
      document.documentMetadata.entities);

  const {
    data: previewUrl,
    isLoading,
    error,
  } = useQuery({
    ...getDocumentPreviewQuery(document?.documentId || null),
    enabled: isOpen && !!document?.documentId,
  });

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  const handleImageError = () => {
    console.error("Failed to load image");
  };

  const renderPreview = () => {
    if (isLoading) {
      return <Skeleton className="w-full h-[500px]" />;
    }

    if (error) {
      return (
        <div className="text-center p-8 text-red-500">
          Failed to load document preview
        </div>
      );
    }

    if (!previewUrl) {
      return <div className="text-center p-8">No preview available</div>;
    }

    const extension = document?.documentExtension?.toLowerCase() || "";

    if (["pdf"].includes(extension)) {
      return (
        <div className="relative">
          <iframe
            src={`${previewUrl}#toolbar=0`}
            className="w-full h-[500px] border-0"
            title={document?.documentDesc}
          />
        </div>
      );
    } else if (["jpg", "jpeg", "png", "gif"].includes(extension)) {
      return (
        <div className="flex justify-center relative">
          <img
            src={previewUrl}
            alt={document?.documentDesc || "Document preview"}
            className={cn(
              "max-h-[500px] max-w-full object-contain",
              !imageLoaded && "hidden"
            )}
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
          {!imageLoaded && <Skeleton className="w-full h-[500px]" />}
        </div>
      );
    } else {
      return (
        <div className="text-center p-8">
          <p className="mb-4">This file type cannot be previewed directly.</p>
          <div className="flex justify-center gap-4">
            <Button onClick={() => window.open(previewUrl, "_blank")}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      );
    }
  };

  // Render AI analysis section
  const renderAiMetadata = () => {
    if (!hasAiMetadata) return null;

    const metadata = document?.documentMetadata;

    return (
      <div className="mt-4 border rounded-md p-4 bg-slate-50">
        <div
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setShowAiMetadata(!showAiMetadata)}
        >
          <div className="flex items-center">
            <Bot className="h-5 w-5 text-blue-500 mr-2" />
            <h3 className="text-md font-medium">AI Document Analysis</h3>
            <Badge variant="outline" className="ml-2 bg-blue-50">
              Analyzed {new Date(metadata.analyzedAt).toLocaleDateString()}
            </Badge>
          </div>
          <Button variant="ghost" size="sm">
            {showAiMetadata ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>

        {showAiMetadata && (
          <Tabs defaultValue="summary" className="mt-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="keywords">Keywords</TabsTrigger>
              <TabsTrigger value="entities">Entities</TabsTrigger>
              <TabsTrigger value="relevance">Relevance</TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="mt-2">
              <div className="p-3 bg-white rounded border">
                <p>{metadata.summary || "No summary available."}</p>
              </div>
            </TabsContent>

            <TabsContent value="keywords" className="mt-2">
              <div className="p-3 bg-white rounded border">
                {metadata.keywords && metadata.keywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {metadata.keywords.map((keyword: string, i: number) => (
                      <Badge key={i} variant="secondary">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p>No keywords available.</p>
                )}

                {metadata.legalConcepts &&
                  metadata.legalConcepts.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium mb-2">
                        Legal Concepts
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {metadata.legalConcepts.map(
                          (concept: string, i: number) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-blue-50"
                            >
                              {concept}
                            </Badge>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </TabsContent>

            <TabsContent value="entities" className="mt-2">
              <div className="p-3 bg-white rounded border">
                {metadata.entities ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {metadata.entities.people &&
                      metadata.entities.people.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">People</h4>
                          <ul className="list-disc pl-5">
                            {metadata.entities.people.map(
                              (person: string, i: number) => (
                                <li key={i}>{person}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {metadata.entities.organizations &&
                      metadata.entities.organizations.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">
                            Organizations
                          </h4>
                          <ul className="list-disc pl-5">
                            {metadata.entities.organizations.map(
                              (org: string, i: number) => (
                                <li key={i}>{org}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {metadata.entities.locations &&
                      metadata.entities.locations.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">
                            Locations
                          </h4>
                          <ul className="list-disc pl-5">
                            {metadata.entities.locations.map(
                              (location: string, i: number) => (
                                <li key={i}>{location}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {metadata.entities.dates &&
                      metadata.entities.dates.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Dates</h4>
                          <ul className="list-disc pl-5">
                            {metadata.entities.dates.map(
                              (date: string, i: number) => (
                                <li key={i}>{date}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {metadata.entities.monetaryValues &&
                      metadata.entities.monetaryValues.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">
                            Monetary Values
                          </h4>
                          <ul className="list-disc pl-5">
                            {metadata.entities.monetaryValues.map(
                              (value: string, i: number) => (
                                <li key={i}>{value}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                  </div>
                ) : (
                  <p>No entities detected.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="relevance" className="mt-2">
              <div className="p-3 bg-white rounded border">
                <p className="mb-4">
                  {metadata.caseRelevance ||
                    "No relevance assessment available."}
                </p>
                <div className="mt-2">
                  <h4 className="text-sm font-medium mb-1">Confidence Score</h4>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full"
                      style={{ width: `${(metadata.confidence || 0) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-right mt-1">
                    {Math.round((metadata.confidence || 0) * 100)}%
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <ScrollArea className="w-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium">
              Document Preview
            </DialogTitle>
            <div className="mt-2">
              <h3 className="text-xl font-semibold">
                {document?.documentDesc}
              </h3>
              <div className="mt-2 text-sm text-muted-foreground space-y-1">
                <p>
                  <strong>Type:</strong> {document?.documentType}
                </p>
                <p>
                  <strong>Format:</strong>{" "}
                  {document?.documentExtension?.toUpperCase()}
                </p>
                {(document?.caseTitle ||
                  document?.caseInfo?.case?.caseTitle) && (
                  <p>
                    <strong>Case:</strong>{" "}
                    {document?.caseTitle || document?.caseInfo?.case?.caseTitle}
                  </p>
                )}
                {(document?.lawFirmName ||
                  document?.caseInfo?.case?.caseLawFirmRelations?.[0]?.lawFirm
                    ?.name) && (
                  <p>
                    <strong>Law Firm:</strong>{" "}
                    {document?.lawFirmName ||
                      document?.caseInfo?.case?.caseLawFirmRelations?.[0]
                        ?.lawFirm?.name}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => previewUrl && window.open(previewUrl, "_blank")}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open in new tab
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a
                  href={previewUrl || "#"}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </a>
              </Button>
            </div>
          </DialogHeader>
          <div className="mt-4">{renderPreview()}</div>

          {/* AI Metadata Section */}
          {renderAiMetadata()}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
