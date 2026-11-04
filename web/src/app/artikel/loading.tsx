export default function Loading() {
  return (
    <div className="editorial-shell py-14">
      <div className="h-3 w-36 animate-pulse bg-[#c8d0cb]" />

      <div className="mt-6 h-10 w-full max-w-md animate-pulse border-b border-[#c8d0cb] bg-[#e8ece9]" />

      <div className="mt-6 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-8 w-24 animate-pulse border-b border-[#d6dcd8] bg-[#e8ece9]"
          />
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden border-t border-[#c8d0cb]"
          >
            <div className="aspect-[16/10] animate-pulse bg-[#dce1de]" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-20 animate-pulse bg-[#c8d0cb]" />
              <div className="h-4 w-full animate-pulse bg-[#d6dcd8]" />
              <div className="h-4 w-3/4 animate-pulse bg-[#d6dcd8]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
