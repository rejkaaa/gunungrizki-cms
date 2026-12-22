export type ArsipCategory = {
  id: string;
  name: string;
  slug: string;
  order: number;
};

export type PublicDocumentSummary = {
  id: string;
  title: string;
  year: number;
  size: number;
  category: ArsipCategory;
  coverImage: { storedName: string; alt: string | null } | null;
};

export type PublishedDocumentYear = { year: number; count: number };

export type PublishedDocumentPage = {
  data: PublicDocumentSummary[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type PublishedDocumentArchiveGroup = {
  year: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  documents: PublicDocumentSummary[];
};

export type PublishedDocumentArchive = {
  years: PublishedDocumentYear[];
  categories: ArsipCategory[];
  recent: PublicDocumentSummary | null;
  groups: PublishedDocumentArchiveGroup[];
};

export type ArsipDoc = {
  id: string;
  title: string;
  category: ArsipCategory;
  coverImage: { storedName: string; alt: string | null } | null;
  sizeLabel: string;
  url: string;
};

export type ArsipGroup = {
  year: number;
  docs: ArsipDoc[];
  total: number;
  page: number;
  totalPages: number;
};
