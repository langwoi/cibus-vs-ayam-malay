export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat daftar pengguna"
      className="mx-auto w-full max-w-4xl p-8"
    >
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-9 w-64 rounded-md bg-[#E2E8F0]" />
        <ul className="mt-5 divide-y divide-[#E6ECF3]">
          {[0, 1, 2, 3, 4].map((row) => (
            <li
              key={row}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-44 max-w-full rounded bg-[#E2E8F0]" />
                <div className="h-3 w-64 max-w-full rounded bg-[#E2E8F0]" />
              </div>
              <div className="h-10 w-28 shrink-0 rounded-lg bg-[#E2E8F0]" />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
