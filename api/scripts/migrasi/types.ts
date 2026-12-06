export type ItemWp = {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  status: string;
  postDate: string;
  postType: string;
  categories: string[];
  attachmentUrl?: string;
  thumbnailId?: string;
  /** id lampiran WordPress yang menjadi galeri artikel, berurutan. */
  galeriIds?: string[];
  wpId: string;
};

export type PetaMedia = {
  mediaId: string;
  urlBaru: string;
  urlLama: string;
};
