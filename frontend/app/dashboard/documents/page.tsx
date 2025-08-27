/* eslint-disable jsx-a11y/alt-text */
"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  FileText,
  Image,
  Upload,
  ChevronRight,
  X,
  Filter,
  ArrowUpDown,
  Clock,
  Folder,
  List,
  Grid,
  Home,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { DebouncedInput } from "@/components/ui/debounced-input";
import { DocumentPreviewDialog } from "@/components/ui/document-preview-dialog";
import { getCasesQuery } from "@/repository/tanstack/cases.query";
import { getDocumentStatsQuery } from "@/repository/tanstack/documents.query";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface Document {
  documentId: number;
  documentType: string;
  documentDesc: string;
  documentLink: string;
  documentIsSigned: boolean;
  documentSize: number;
  documentExtension: string;
  isCorrespondence: boolean;
  caseId: number;
  createdAt: string;
  updatedAt: string;
  caseInfo?: any;
  caseTitle?: string;
  lawFirmName?: string;
  matchReasons?: string[];
  score?: number;
}

// Type definitions for tile view navigation
type ViewMode = "list" | "tile";
type NavigationLevel = "root" | "case" | "documentType";

export default function DocumentsPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>("all");
  const [documentType, setDocumentType] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isCorrespondence, setIsCorrespondence] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<Document[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showSearchResults, setShowSearchResults] = useState<boolean>(false);
  const [activeSearch, setActiveSearch] = useState<string | null>(null);

  // New state variables for tile view
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [navigationLevel, setNavigationLevel] =
    useState<NavigationLevel>("root");
  const [currentCaseId, setCurrentCaseId] = useState<string | null>(null);
  const [currentDocType, setCurrentDocType] = useState<string | null>(null);

  // Fetch document stats using Tanstack Query
  const { data: statsData, isLoading: isLoadingStats } = useQuery(
    getDocumentStatsQuery()
  );

  const stats = useMemo(() => {
    if (isLoadingStats || !statsData) {
      return {
        totalDocuments: 0,
        storageUsed: 0,
        totalStorage: 5,
        signatures: {
          total: 0,
          pending: 0,
        },
        documentTypes: {
          pdf: 0,
          word: 0,
          images: 0,
          others: 0,
        },
        caseCount: 0,
      };
    }
    return statsData;
  }, [statsData, isLoadingStats]);

  const [sorting, setSorting] = useState({
    column: "createdAt",
    direction: "desc" as "asc" | "desc",
  });

  const [filters, setFilters] = useState({
    searchTerm: "",
    documentType: [] as string[],
    extension: [] as string[],
    isSigned: [] as boolean[],
    isCorrespondence: [] as boolean[],
  });

  const [previewDocument, setPreviewDocument] = useState<Document | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Fetch cases using Tanstack Query
  const { data: casesData, isLoading: isLoadingCases } = useQuery(
    getCasesQuery()
  );
  const cases = useMemo(() => casesData || [], [casesData]);

  // Function to handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  // Function to handle document upload
  const handleUpload = async () => {
    if (!file || !selectedCaseId || selectedCaseId === "all" || !documentType) {
      setUploadError("Please fill in all required fields");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("caseId", selectedCaseId);
    formData.append("documentType", documentType);
    formData.append("isCorrespondence", isCorrespondence.toString());
    if (description) {
      formData.append("documentDesc", description);
    }

    try {
      // Custom XMLHttpRequest to track upload progress
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round(
            (event.loaded / event.total) * 100
          );
          setUploadProgress(percentComplete);
        }
      });

      // Return a promise that resolves when the request completes
      const uploadPromise = new Promise<any>((resolve, reject) => {
        xhr.open("POST", "/api/documents");

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve(data);
            } catch {
              reject(new Error("Invalid response format"));
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText);
              reject(new Error(errorData.error || "Upload failed"));
            } catch {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error during upload"));
        };

        xhr.send(formData);
      });

      // Wait for the upload to complete
      await uploadPromise;

      // Success! Reset form and refresh documents list
      setUploadProgress(100);
      setTimeout(() => {
        setUploadProgress(0);
        handleUploadComplete();

        // Refresh all documents after successful upload
        fetchAllDocuments();
      }, 500); // Short delay to show 100% progress
    } catch (error) {
      console.error("Error uploading document:", error);
      setUploadError(
        error instanceof Error ? error.message : "Failed to upload document"
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Function to fetch documents for a specific case
  const fetchDocuments = async (caseId: number) => {
    try {
      const response = await fetch(`/api/documents?caseId=${caseId}`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
    }
  };

  // Function to fetch all documents
  const fetchAllDocuments = async () => {
    try {
      const response = await fetch("/api/documents?caseId=all");
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);

        // Reset navigation in tile view when fetching all documents
        if (viewMode === "tile") {
          setNavigationLevel("root");
          setCurrentCaseId(null);
          setCurrentDocType(null);
        }
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
    }
  };

  // Fetch all documents on initial load
  useEffect(() => {
    fetchAllDocuments();
  }, []);

  // Handle case selection change
  const handleCaseChange = (value: string) => {
    setSelectedCaseId(value);
    if (value && value !== "all") {
      fetchDocuments(parseInt(value));

      // In tile view, navigate to the selected case
      if (viewMode === "tile") {
        navigateToCase(value);
      }
    } else {
      fetchAllDocuments();

      // In tile view, reset navigation when "All Cases" is selected
      if (viewMode === "tile") {
        resetNavigation();
      }
    }
  };

  // New navigation functions for tile view
  const navigateToCase = (caseId: string) => {
    setCurrentCaseId(caseId);
    setNavigationLevel("case");
    fetchDocuments(parseInt(caseId));
  };

  const navigateToDocumentType = (docType: string) => {
    setCurrentDocType(docType);
    setNavigationLevel("documentType");
  };

  const navigateUp = () => {
    if (navigationLevel === "documentType") {
      setNavigationLevel("case");
      setCurrentDocType(null);
    } else if (navigationLevel === "case") {
      setNavigationLevel("root");
      setCurrentCaseId(null);
      fetchAllDocuments();
    }
  };

  const resetNavigation = () => {
    setNavigationLevel("root");
    setCurrentCaseId(null);
    setCurrentDocType(null);
    fetchAllDocuments();
  };

  const toggleViewMode = () => {
    const newMode = viewMode === "list" ? "tile" : "list";
    setViewMode(newMode);

    // Reset navigation when switching to tile view
    if (newMode === "tile") {
      resetNavigation();
    } else {
      // When switching back to list view
      // Reset to the selected case if there was one
      if (selectedCaseId !== "all") {
        fetchDocuments(parseInt(selectedCaseId));
      } else {
        fetchAllDocuments();
      }
    }

    // Clear search results when switching views
    if (showSearchResults) {
      setSearchTerm("");
      setShowSearchResults(false);
      setSearchResults([]);
      setActiveSearch(null);
    }
  };

  const handleUploadComplete = () => {
    setIsUploadDialogOpen(false);
    setFile(null);
    setSelectedCaseId("all");
    setDocumentType("");
    setDescription("");
    setIsCorrespondence(false);
  };

  // Add these new functions for filtering and sorting
  const updateFilter = (filterType: string, value: any) => {
    setFilters((prev) => {
      const currentValues = prev[filterType as keyof typeof prev] as any[];
      if (currentValues.includes(value)) {
        return {
          ...prev,
          [filterType]: currentValues.filter((v) => v !== value),
        };
      } else {
        return {
          ...prev,
          [filterType]: [...currentValues, value],
        };
      }
    });
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: "",
      documentType: [],
      extension: [],
      isSigned: [],
      isCorrespondence: [],
    });
    setSearchTerm("");
    setShowSearchResults(false);
    setSearchResults([]);
    setActiveSearch(null);
  };

  const toggleSort = (column: string) => {
    setSorting((prev) => ({
      column,
      direction:
        prev.column === column && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Filtered and sorted documents
  const filteredAndSortedDocuments = useMemo(() => {
    // If we're in search mode and have search results, use those instead
    if (showSearchResults && searchResults.length > 0) {
      return searchResults;
    }

    if (!documents.length) return [];

    // Apply filters
    let filtered = [...documents];

    // Search term filter (only used when not in smart search mode)
    if (filters.searchTerm && !showSearchResults) {
      const search = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (doc) =>
          doc.documentDesc?.toLowerCase().includes(search) ||
          doc.documentType?.toLowerCase().includes(search) ||
          doc.documentExtension?.toLowerCase().includes(search)
      );
    }

    // Document type filter
    if (filters.documentType.length > 0) {
      filtered = filtered.filter((doc) =>
        filters.documentType.includes(doc.documentType)
      );
    }

    // Extension filter
    if (filters.extension.length > 0) {
      filtered = filtered.filter((doc) =>
        filters.extension.includes(doc.documentExtension)
      );
    }

    // Is signed filter
    if (filters.isSigned.length > 0) {
      filtered = filtered.filter((doc) =>
        filters.isSigned.includes(doc.documentIsSigned)
      );
    }

    // Is correspondence filter
    if (filters.isCorrespondence.length > 0) {
      filtered = filtered.filter((doc) =>
        filters.isCorrespondence.includes(doc.isCorrespondence)
      );
    }

    // Apply sorting
    return filtered.sort((a, b) => {
      const direction = sorting.direction === "asc" ? 1 : -1;

      switch (sorting.column) {
        case "documentDesc":
          return (
            (a.documentDesc || "").localeCompare(b.documentDesc || "") *
            direction
          );
        case "documentType":
          return (
            (a.documentType || "").localeCompare(b.documentType || "") *
            direction
          );
        case "size":
          return (a.documentSize - b.documentSize) * direction;
        case "extension":
          return (
            (a.documentExtension || "").localeCompare(
              b.documentExtension || ""
            ) * direction
          );
        case "createdAt":
          return (
            (new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime()) *
            direction
          );
        default:
          return 0;
      }
    });
  }, [documents, filters, sorting, showSearchResults, searchResults]);

  // Get unique values for filter dropdowns
  const getUniqueValues = (docs: Document[], field: keyof Document) => {
    if (!docs || !docs.length) return [];
    const values = docs.map((doc) => doc[field]);
    return [...new Set(values.filter(Boolean))];
  };

  const uniqueDocumentTypes = getUniqueValues(
    documents,
    "documentType"
  ) as string[];
  const uniqueExtensions = getUniqueValues(
    documents,
    "documentExtension"
  ) as string[];

  const handlePreviewDocument = async (doc: Document) => {
    // If document already has case info, just show it
    if (doc.caseTitle && doc.lawFirmName) {
      setPreviewDocument(doc);
      setIsPreviewOpen(true);
      return;
    }

    // If document has caseInfo but not direct properties, just show it
    if (doc.caseInfo?.case) {
      setPreviewDocument(doc);
      setIsPreviewOpen(true);
      return;
    }

    // Otherwise fetch the case information
    try {
      const response = await fetch(`/api/cases/${doc.caseId}`);
      if (response.ok) {
        const data = await response.json();

        // Set enhanced document with case info (supports both methods)
        setPreviewDocument({
          ...doc,
          caseInfo: data,
          // Also set direct properties for components that use them
          caseTitle: data.case?.caseTitle,
          lawFirmName: data.case?.caseLawFirmRelations?.[0]?.lawFirm?.name,
        });
      } else {
        // If fetch fails, still show what we have
        setPreviewDocument(doc);
      }

      setIsPreviewOpen(true);
    } catch (error) {
      console.error("Error fetching case details:", error);
      setPreviewDocument(doc);
      setIsPreviewOpen(true);
    }
  };

  // Add smart search function
  const performSmartSearch = async (query: string) => {
    if (!query || query.trim() === "") {
      setShowSearchResults(false);
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setActiveSearch(query);

    try {
      const searchParams = new URLSearchParams({
        q: query,
        caseId: selectedCaseId,
      });

      const response = await fetch(`/api/documents/search?${searchParams}`);

      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
        setShowSearchResults(true);
      } else {
        // If search fails, fall back to client-side filtering
        setShowSearchResults(false);
        console.error("Search failed, falling back to client filtering");
      }
    } catch (error) {
      console.error("Error in smart search:", error);
      setShowSearchResults(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle search term changes
  const handleSearchChange = (value: string | number) => {
    const strValue = value.toString();
    setSearchTerm(strValue);

    // Update filters state
    setFilters((prev) => ({ ...prev, searchTerm: strValue }));

    // Perform search if term is long enough
    if (strValue.trim().length >= 2) {
      performSmartSearch(strValue);
    } else if (strValue.trim() === "") {
      setShowSearchResults(false);
      setSearchResults([]);
      setActiveSearch(null);
    }
  };

  return (
    <div className="min-h-screen bg-background w-full">
      <main className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Document Center</h2>
            <p className="text-muted-foreground">
              Manage and track all your case documents
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleViewMode}
              className="h-9 w-9"
              title={
                viewMode === "list"
                  ? "Switch to tile view"
                  : "Switch to list view"
              }
            >
              {viewMode === "list" ? (
                <Grid className="h-4 w-4" />
              ) : (
                <List className="h-4 w-4" />
              )}
            </Button>
            <Button
              className="gap-1"
              onClick={() => setIsUploadDialogOpen(true)}
            >
              <Upload className="h-4 w-4" /> Upload Document
            </Button>
          </div>
        </div>

        {/* Stats Cards - Updated to match Tasks page style */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Documents Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-blue-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Total Documents</p>
                  <h3 className="text-2xl font-bold mt-1">
                    {isLoadingStats ? "..." : stats.totalDocuments}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Across {isLoadingStats ? "..." : stats.caseCount} cases
                  </p>
                </div>
                <FileText className="h-5 w-5 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          {/* Storage Used Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-green-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Storage Used</p>
                  <h3 className="text-2xl font-bold mt-1">
                    {isLoadingStats ? "..." : stats.storageUsed} GB
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    of {isLoadingStats ? "..." : stats.totalStorage} GB total
                    storage
                  </p>
                </div>
                <div>
                  <Clock className="h-5 w-5 text-green-500" />
                </div>
              </div>
              <Progress
                className="h-2 mt-2"
                value={
                  isLoadingStats
                    ? 0
                    : (stats.storageUsed / stats.totalStorage) * 100
                }
              />
            </CardContent>
          </Card>

          {/* Document Types Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-purple-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Document Types</p>
                  <h3 className="text-2xl font-bold mt-1">
                    {isLoadingStats
                      ? "..."
                      : Object.values(stats.documentTypes).filter((v) => v > 0)
                          .length}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, Word, Images, Others
                  </p>
                </div>
                <Image className="h-5 w-5 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search Section */}
        <div className="mb-6 flex flex-wrap gap-3">
          {/* Case selector */}
          <div className="w-64">
            <Select value={selectedCaseId} onValueChange={handleCaseChange}>
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    isLoadingCases ? "Loading cases..." : "All Cases"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cases</SelectItem>
                {isLoadingCases ? (
                  <SelectItem value="loading" disabled>
                    Loading cases...
                  </SelectItem>
                ) : (
                  cases.map((caseItem) => (
                    <SelectItem
                      key={caseItem.caseId}
                      value={caseItem.caseId.toString()}
                    >
                      {caseItem.caseTitle}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Search input - Updated to use enhanced DebouncedInput */}
          <div className="relative flex-1 max-w-md">
            <DebouncedInput
              placeholder="Search documents (content, people, dates, etc)..."
              value={searchTerm}
              onChange={handleSearchChange}
              debounce={600}
              showSearchIcon={true}
              isSearching={isSearching}
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => {
                  setSearchTerm("");
                  setShowSearchResults(false);
                  setSearchResults([]);
                  setActiveSearch(null);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Document Type Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Document Type
                {filters.documentType.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.documentType.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {[
                "contract",
                "report",
                "letter",
                "invoice",
                "other",
                ...uniqueDocumentTypes,
              ]
                .filter((value, index, self) => self.indexOf(value) === index)
                .map((type) => (
                  <DropdownMenuCheckboxItem
                    key={type}
                    checked={filters.documentType.includes(type)}
                    onCheckedChange={() => updateFilter("documentType", type)}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* File Type Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                File Type
                {filters.extension.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.extension.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Filter by File Type</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {["pdf", "docx", "jpg", "png", ...uniqueExtensions]
                .filter((value, index, self) => self.indexOf(value) === index)
                .map((ext) => (
                  <DropdownMenuCheckboxItem
                    key={ext}
                    checked={filters.extension.includes(ext)}
                    onCheckedChange={() => updateFilter("extension", ext)}
                  >
                    .{ext.toUpperCase()}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Is Signed Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Is Signed
                {filters.isSigned.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.isSigned.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filter by Is Signed</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={filters.isSigned.includes(true)}
                onCheckedChange={() => updateFilter("isSigned", true)}
              >
                Is Signed
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.isSigned.includes(false)}
                onCheckedChange={() => updateFilter("isSigned", false)}
              >
                Not Signed
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Is Correspondence Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Correspondence
                {filters.isCorrespondence.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.isCorrespondence.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filter by Correspondence</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={filters.isCorrespondence.includes(true)}
                onCheckedChange={() => updateFilter("isCorrespondence", true)}
              >
                Is Correspondence
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.isCorrespondence.includes(false)}
                onCheckedChange={() => updateFilter("isCorrespondence", false)}
              >
                Not Correspondence
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters Button */}
          {(Object.values(filters).some((f) =>
            Array.isArray(f) ? f.length > 0 : f !== ""
          ) ||
            activeSearch) && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          )}
        </div>

        {/* Search Status */}
        {activeSearch && (
          <div className="mb-4 flex items-center">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">
                {searchResults.length === 0 ? (
                  "No documents found matching your search"
                ) : (
                  <>
                    Found{" "}
                    <span className="font-medium">{searchResults.length}</span>{" "}
                    document
                    {searchResults.length !== 1 ? "s" : ""} matching
                    <span className="mx-1 px-2 py-0.5 bg-primary/10 text-primary rounded-md font-medium">
                      {activeSearch}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        )}

        {/* Breadcrumb navigation for tile view */}
        {viewMode === "tile" && (
          <div className="mb-4">
            {navigationLevel !== "root" && (
              <Button
                variant="outline"
                size="sm"
                className="mb-2 md:hidden"
                onClick={navigateUp}
              >
                <ChevronRight className="h-4 w-4 mr-1 rotate-180" /> Back
              </Button>
            )}

            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Button
                      variant="link"
                      className="p-0 h-auto font-normal"
                      onClick={resetNavigation}
                    >
                      <Home className="h-3.5 w-3.5 mr-1" />
                      Home
                    </Button>
                  </BreadcrumbLink>
                </BreadcrumbItem>

                {navigationLevel === "case" && currentCaseId && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>
                        {cases.find(
                          (c) => c.caseId.toString() === currentCaseId
                        )?.caseTitle || "Case"}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}

                {navigationLevel === "documentType" && currentDocType && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Button
                          variant="link"
                          className="p-0 h-auto font-normal"
                          onClick={() => navigateUp()}
                        >
                          {cases.find(
                            (c) => c.caseId.toString() === currentCaseId
                          )?.caseTitle || "Case"}
                        </Button>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>
                        {currentDocType.charAt(0).toUpperCase() +
                          currentDocType.slice(1)}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        )}

        {/* Filtered and sorted documents */}
        <div className="mt-6">
          {/* Tile View */}
          {viewMode === "tile" && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {/* Root Level - Show Cases as Folders */}

              {(Object.values(filters).some((f) =>
                Array.isArray(f) ? f.length > 0 : f !== ""
              ) ||
                activeSearch) && (
                // If filters are active, show a special folder for filtered results
                <div className="col-span-full">
                  {/* Show filtered documents in a grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {filteredAndSortedDocuments.length === 0 ? (
                      <div className="col-span-full text-center py-10 text-muted-foreground">
                        <p>No documents match the current filters</p>
                      </div>
                    ) : (
                      filteredAndSortedDocuments.map((doc) => (
                        <div
                          key={doc.documentId}
                          className="bg-white border rounded-lg p-4 gap-3 cursor-pointer hover:bg-slate-50 transition-colors flex flex-col items-center"
                          onClick={() => handlePreviewDocument(doc)}
                        >
                          {activeSearch && (
                            <div className="flex items-center justify-center">
                              <Breadcrumb>
                                <BreadcrumbList>
                                  <BreadcrumbItem>
                                    <BreadcrumbLink asChild>
                                      <Button
                                        variant="link"
                                        className="p-0 h-auto font-normal"
                                        onClick={resetNavigation}
                                      >
                                        <Home className="h-3.5 w-3.5 mr-1" />
                                        Home
                                      </Button>
                                    </BreadcrumbLink>
                                  </BreadcrumbItem>
                                  <BreadcrumbSeparator />
                                  <BreadcrumbItem>
                                    <BreadcrumbLink asChild>
                                      <Button
                                        variant="link"
                                        className="p-0 h-auto font-normal"
                                        onClick={() => navigateUp()}
                                      >
                                        {cases.find(
                                          (c) => c.caseId === doc.caseId
                                        )?.caseTitle || "Case"}
                                      </Button>
                                    </BreadcrumbLink>
                                  </BreadcrumbItem>
                                  <BreadcrumbSeparator />
                                  <BreadcrumbItem>
                                    <BreadcrumbPage>
                                      {doc.documentType
                                        .charAt(0)
                                        .toUpperCase() +
                                        doc.documentType.slice(1)}
                                    </BreadcrumbPage>
                                  </BreadcrumbItem>
                                </BreadcrumbList>
                              </Breadcrumb>
                            </div>
                          )}
                          <div className="bg-gray-100 rounded-lg">
                            {doc.documentExtension === "pdf" ? (
                              <FileText className="h-6 w-6 text-red-500" />
                            ) : doc.documentExtension === "docx" ? (
                              <FileText className="h-6 w-6 text-blue-500" />
                            ) : ["jpg", "png", "jpeg", "gif"].includes(
                                doc.documentExtension
                              ) ? (
                              <Image className="h-6 w-6 text-purple-500" />
                            ) : (
                              <FileText className="h-6 w-6 text-gray-500" />
                            )}
                          </div>
                          <p className="text-sm font-medium text-center truncate max-w-full">
                            {doc.documentDesc}
                          </p>
                          <div className="flex items-center justify-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {(doc.documentSize / 1024 / 1024).toFixed(1)}
                              MB
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {!(
                Object.values(filters).some((f) =>
                  Array.isArray(f) ? f.length > 0 : f !== ""
                ) || activeSearch
              ) &&
                navigationLevel === "root" && (
                  <>
                    {/* Check if filters are active */}
                    {
                      // If no filters are active, show cases as normal
                      cases.map((caseItem) => (
                        <div
                          key={caseItem.caseId}
                          className="bg-white border rounded-lg p-4 cursor-pointer hover:bg-slate-50 transition-colors flex flex-col items-center"
                          onClick={() =>
                            navigateToCase(caseItem.caseId.toString())
                          }
                        >
                          <div className="mb-2 bg-blue-100 p-3 rounded-lg">
                            <Folder className="h-6 w-6 text-blue-500" />
                          </div>
                          <p className="text-sm font-medium text-center truncate max-w-full">
                            {caseItem.caseTitle}
                          </p>
                        </div>
                      ))
                    }
                  </>
                )}

              {/* Case Level - Show Document Types as Folders */}
              {!(
                Object.values(filters).some((f) =>
                  Array.isArray(f) ? f.length > 0 : f !== ""
                ) || activeSearch
              ) &&
                navigationLevel === "case" && (
                  <>
                    {/* Apply filters to documents first */}
                    {(() => {
                      // Get documents for this case, with filters applied
                      const filteredDocs = filteredAndSortedDocuments.filter(
                        (doc) => doc.caseId.toString() === currentCaseId
                      );

                      // Get unique document types from filtered documents
                      const uniqueTypes = Array.from(
                        new Set(filteredDocs.map((doc) => doc.documentType))
                      );

                      // Check if filters are affecting the results
                      const hasActiveFilters =
                        Object.values(filters).some((f) =>
                          Array.isArray(f) ? f.length > 0 : f !== ""
                        ) || activeSearch;

                      // If there are active filters but no results, show a message
                      if (hasActiveFilters && uniqueTypes.length === 0) {
                        return (
                          <div className="col-span-full">
                            <div className="mb-4 flex items-center gap-2">
                              <Badge variant="outline" className="font-normal">
                                No document types match current filters
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={clearFilters}
                              >
                                Clear Filters
                              </Button>
                            </div>
                          </div>
                        );
                      }

                      // Return document type folders
                      return uniqueTypes.map((type) => (
                        <div
                          key={type}
                          className="bg-white border rounded-lg p-4 cursor-pointer hover:bg-slate-50 transition-colors flex flex-col items-center"
                          onClick={() => navigateToDocumentType(type)}
                        >
                          <div className="mb-2 bg-purple-100 p-3 rounded-lg">
                            <Folder className="h-6 w-6 text-purple-500" />
                          </div>
                          <p className="text-sm font-medium text-center truncate max-w-full">
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                          </p>
                          <span className="text-xs text-muted-foreground mt-1">
                            {
                              filteredDocs.filter(
                                (doc) => doc.documentType === type
                              ).length
                            }{" "}
                            documents
                          </span>
                        </div>
                      ));
                    })()}
                  </>
                )}

              {/* Document Type Level - Show Documents */}
              {!(
                Object.values(filters).some((f) =>
                  Array.isArray(f) ? f.length > 0 : f !== ""
                ) || activeSearch
              ) &&
                navigationLevel === "documentType" &&
                currentDocType && (
                  <>
                    {/* Apply all filters to documents */}
                    {(() => {
                      // Get filtered documents for this case and document type
                      const filteredDocs = filteredAndSortedDocuments.filter(
                        (doc) =>
                          doc.caseId.toString() === currentCaseId &&
                          doc.documentType === currentDocType
                      );

                      // Check if filters are affecting the results
                      const hasActiveFilters =
                        Object.values(filters).some((f) =>
                          Array.isArray(f) ? f.length > 0 : f !== ""
                        ) || activeSearch;

                      // If there are active filters but no results, show a message
                      if (hasActiveFilters && filteredDocs.length === 0) {
                        return (
                          <div className="col-span-full">
                            <div className="mb-4 flex items-center gap-2">
                              <Badge variant="outline" className="font-normal">
                                No documents match current filters
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={clearFilters}
                              >
                                Clear Filters
                              </Button>
                            </div>
                          </div>
                        );
                      }

                      // If no results (even without filters), show empty state
                      if (filteredDocs.length === 0) {
                        return (
                          <div className="col-span-full text-center py-10 text-muted-foreground">
                            <p>No documents found</p>
                          </div>
                        );
                      }

                      // Otherwise, show the documents
                      return filteredDocs.map((doc) => (
                        <div
                          key={doc.documentId}
                          className="bg-white border gap-3 rounded-lg p-4 cursor-pointer hover:bg-slate-50 transition-colors flex flex-col items-center"
                          onClick={() => handlePreviewDocument(doc)}
                        >
                          <div className="mb-2 bg-gray-100 rounded-lg">
                            {doc.documentExtension === "pdf" ? (
                              <FileText className="h-6 w-6 text-red-500" />
                            ) : doc.documentExtension === "docx" ? (
                              <FileText className="h-6 w-6 text-blue-500" />
                            ) : ["jpg", "png", "jpeg", "gif"].includes(
                                doc.documentExtension
                              ) ? (
                              <Image className="h-6 w-6 text-purple-500" />
                            ) : (
                              <FileText className="h-6 w-6 text-gray-500" />
                            )}
                          </div>
                          <p className="text-sm font-medium text-center truncate max-w-full">
                            {doc.documentDesc}
                          </p>
                          <div className="flex items-center justify-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {(doc.documentSize / 1024 / 1024).toFixed(1)} MB
                            </Badge>
                          </div>
                        </div>
                      ));
                    })()}
                  </>
                )}

              {/* Empty state is now handled within each section */}
            </div>
          )}

          {/* List View */}
          {viewMode === "list" && (
            <div className={cn("rounded-lg border")}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead
                      onClick={() => toggleSort("documentDesc")}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center">
                        Document
                        {sorting.column === "documentDesc" && (
                          <ArrowUpDown
                            className={cn(
                              "ml-1 h-4 w-4",
                              sorting.direction === "desc" &&
                                "transform rotate-180"
                            )}
                          />
                        )}
                      </div>
                    </TableHead>
                    <TableHead
                      onClick={() => toggleSort("documentType")}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center">
                        Type
                        {sorting.column === "documentType" && (
                          <ArrowUpDown
                            className={cn(
                              "ml-1 h-4 w-4",
                              sorting.direction === "desc" &&
                                "transform rotate-180"
                            )}
                          />
                        )}
                      </div>
                    </TableHead>
                    <TableHead
                      onClick={() => toggleSort("size")}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center">
                        Size
                        {sorting.column === "size" && (
                          <ArrowUpDown
                            className={cn(
                              "ml-1 h-4 w-4",
                              sorting.direction === "desc" &&
                                "transform rotate-180"
                            )}
                          />
                        )}
                      </div>
                    </TableHead>
                    <TableHead
                      onClick={() => toggleSort("createdAt")}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center">
                        Date Added
                        {sorting.column === "createdAt" && (
                          <ArrowUpDown
                            className={cn(
                              "ml-1 h-4 w-4",
                              sorting.direction === "desc" &&
                                "transform rotate-180"
                            )}
                          />
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center py-10 text-muted-foreground"
                      >
                        No documents found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAndSortedDocuments.map((doc) => (
                      <TableRow
                        key={doc.documentId}
                        className="cursor-pointer hover:bg-slate-50"
                        onClick={() => handlePreviewDocument(doc)}
                      >
                        <TableCell>
                          <div className="bg-gray-100 p-2 rounded flex items-center justify-center">
                            {doc.documentExtension === "pdf" ? (
                              <FileText className="h-6 w-6 text-red-500" />
                            ) : doc.documentExtension === "docx" ? (
                              <FileText className="h-6 w-6 text-blue-500" />
                            ) : ["jpg", "png", "jpeg", "gif"].includes(
                                doc.documentExtension
                              ) ? (
                              <Image className="h-6 w-6 text-purple-500" />
                            ) : (
                              <FileText className="h-6 w-6 text-gray-500" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          <div>
                            {doc.documentDesc}
                            {showSearchResults &&
                              doc.matchReasons &&
                              doc.matchReasons.length > 0 && (
                                <div className="mt-1 text-xs text-muted-foreground">
                                  {doc.matchReasons[0]}
                                  {doc.matchReasons.length > 1 && (
                                    <span className="ml-1">
                                      +{doc.matchReasons.length - 1} more match
                                      {doc.matchReasons.length > 2 ? "es" : ""}
                                    </span>
                                  )}
                                </div>
                              )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {doc.documentType.charAt(0).toUpperCase() +
                              doc.documentType.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {(doc.documentSize / 1024 / 1024).toFixed(1)} MB
                        </TableCell>
                        <TableCell>
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row click when clicking directly on button
                              handlePreviewDocument(doc);
                            }}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Upload Dialog */}
        <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
              <DialogDescription>Upload a document to a case</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Assign to Case
                </label>
                <Select
                  value={selectedCaseId}
                  onValueChange={setSelectedCaseId}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        isLoadingCases ? "Loading cases..." : "Select a case"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingCases ? (
                      <SelectItem value="loading" disabled>
                        Loading cases...
                      </SelectItem>
                    ) : (
                      cases.map((caseItem) => (
                        <SelectItem
                          key={caseItem.caseId}
                          value={caseItem.caseId.toString()}
                        >
                          {caseItem.caseTitle}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Document Type
                </label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="report">Report</SelectItem>
                    <SelectItem value="letter">Letter</SelectItem>
                    <SelectItem value="invoice">Invoice</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Description
                </label>
                <Textarea
                  placeholder="Enter document description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2 mt-4">
                <Switch
                  id="is-correspondence"
                  checked={isCorrespondence}
                  onCheckedChange={setIsCorrespondence}
                />
                <Label htmlFor="is-correspondence">Is Correspondence</Label>
              </div>

              <div className="max-w-md">
                <label className="block text-sm font-medium mb-1">
                  Upload File
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <div className="flex flex-col items-center">
                    <Upload className="h-10 w-10 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600 mb-2">
                      Drag and drop your file here, or
                    </p>
                    <Button
                      variant="link"
                      className="text-blue-500"
                      onClick={() =>
                        document.getElementById("fileInput")?.click()
                      }
                    >
                      browse to upload
                    </Button>
                    <input
                      id="fileInput"
                      type="file"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    {file && (
                      <p
                        className="mt-2 text-sm text-gray-600 max-w-full truncate overflow-hidden"
                        title={file.name}
                      >
                        Selected: {file.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              {uploadProgress > 0 && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="h-2" />
                </div>
              )}

              {/* Error message */}
              {uploadError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm">
                  {uploadError}
                </div>
              )}

              <div className="flex justify-end gap-3 mt-6">
                <Button
                  variant="outline"
                  onClick={() => setIsUploadDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  disabled={
                    isUploading ||
                    !file ||
                    !selectedCaseId ||
                    selectedCaseId === "all" ||
                    !documentType
                  }
                  onClick={async () => {
                    await handleUpload();
                    handleUploadComplete();
                  }}
                >
                  {isUploading ? "Uploading..." : "Upload Document"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <DocumentPreviewDialog
          isOpen={isPreviewOpen}
          onOpenChange={setIsPreviewOpen}
          document={previewDocument}
        />
      </main>
    </div>
  );
}
