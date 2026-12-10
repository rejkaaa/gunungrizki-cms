import { useState } from "react";
import { History, RotateCcw, X } from "lucide-react";
import { DiffView } from "./DiffView";
import {
  useRevisions,
  useRevision,
  useRestoreRevision,
} from "@/features/posts/useRevisions";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import type { Post } from "@/features/posts/usePosts";

type Props = {
  postId: string;
  isiSekarang: string;
  onRestored: (post?: Post) => void;
};

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RevisionPanel({ postId, isiSekarang, onRestored }: Props) {
  const { data: revisions, isLoading } = useRevisions(postId);
  const [dipilih, setDipilih] = useState<string | null>(null);

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading revision history...</p>;
  }

  if (!revisions || revisions.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Belum ada riwayat versi. Riwayat dibuat saat draf disimpan berkala atau
        saat artikel diterbitkan.
      </p>
    );
  }

  return (
    <>
      <ul className="space-y-1">
        {revisions.map((rev, index) => (
          <li key={rev.id}>
            <button
              onClick={() => setDipilih(rev.id)}
              className="w-full rounded-md px-2 py-2 text-left hover:bg-slate-50"
            >
              <p className="text-sm text-slate-700">
                {formatWaktu(rev.createdAt)}
                {index === 0 && (
                  <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                    Latest
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-slate-400">
                {rev.editedBy?.name ?? "Deleted user"} &middot; {rev.title}
              </p>
            </button>
          </li>
        ))}
      </ul>

      {dipilih && (
        <RevisionDialog
          revisionId={dipilih}
          postId={postId}
          isiSekarang={isiSekarang}
          onClose={() => setDipilih(null)}
          onRestored={(post) => {
            setDipilih(null);
            onRestored(post);
          }}
        />
      )}
    </>
  );
}

function RevisionDialog({
  revisionId,
  postId,
  isiSekarang,
  onClose,
  onRestored,
}: {
  revisionId: string;
  postId: string;
  isiSekarang: string;
  onClose: () => void;
  onRestored: (post?: Post) => void;
}) {
  const { data: revision, isLoading } = useRevision(revisionId);
  const restore = useRestoreRevision(postId);

  async function handleRestore() {
    if (
      !confirm(
        "Pulihkan isi ke draf kerja? Versi publik tetap tayang sampai draf diterbitkan.",
      )
    ) {
      return;
    }


    try {
      const post = await restore.mutateAsync(revisionId);
      onRestored(post);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-lg bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <div className="flex items-center gap-2">
            <History size={18} className="text-slate-500" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Perbandingan versi
              </p>
              {revision && (
                <p className="text-xs text-slate-500">
                  {formatWaktu(revision.createdAt)} &middot;{" "}
                  {revision.editedBy?.name ?? "Pengguna dihapus"}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* {error && (
          <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )} */}

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && (
            <p className="text-sm text-slate-500">Loading revision...</p>
          )}

          {revision && (
            <>
              <div className="mb-4 flex gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-red-100" />
                  Removed in this revision
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-100" />
                  Added after this revision
                </span>
              </div>

              <p className="mb-1 text-xs font-medium text-slate-500">Title</p>
              <p className="mb-4 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                {revision.title}
              </p>

              <p className="mb-1 text-xs font-medium text-slate-500">Content</p>
              <DiffView lama={revision.content} baru={isiSekarang} />
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
          <button
            onClick={onClose}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            onClick={handleRestore}
            disabled={restore.isPending || isLoading}
            className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <RotateCcw size={15} />
            {restore.isPending ? "Restoring..." : "Restore draft"}
          </button>
        </div>
      </div>
    </div>
  );
}
