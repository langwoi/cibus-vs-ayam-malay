function SidebarSkeleton() {
  return (
    <aside className="hidden border-r border-[#E6ECF3] lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[236px] lg:shrink-0">
      <div
        aria-hidden="true"
        className="flex h-full flex-col gap-10 p-5 motion-safe:animate-pulse"
      >
        <div className="h-9 w-36 rounded-lg bg-[#E2E8F0]" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="h-10 rounded-xl bg-[#E2E8F0]" />
          ))}
        </div>
        <div className="mt-auto flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#E2E8F0]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-[#E2E8F0]" />
            <div className="h-3 w-32 rounded bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    </aside>
  );
}

export function DashboardLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat dashboard"
      className="flex min-h-screen w-full bg-white text-[#12233B]"
    >
      <SidebarSkeleton />
      <main className="min-w-0 flex-1 bg-[#F8FAFC] px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1120px] space-y-6">
          <header className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
              <div className="h-8 w-56 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
            </div>
            <div className="h-10 w-36 rounded-full bg-[#E2E8F0] motion-safe:animate-pulse" />
          </header>

          <section
            aria-hidden="true"
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {[0, 1, 2].map((card) => (
              <div
                key={card}
                className="h-28 rounded-[22px] bg-[#E2E8F0] motion-safe:animate-pulse"
              />
            ))}
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_328px]">
            <section
              aria-hidden="true"
              className="h-64 rounded-[26px] bg-[#D9E2EC] motion-safe:animate-pulse"
            />
            <section
              aria-hidden="true"
              className="h-64 rounded-[26px] bg-[#E2E8F0] motion-safe:animate-pulse"
            />
          </div>

          <section
            aria-hidden="true"
            className="h-56 rounded-[26px] bg-[#E2E8F0] motion-safe:animate-pulse"
          />
        </div>
      </main>
    </div>
  );
}

export function TransactionsLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat daftar transaksi"
      className="flex min-h-screen w-full overflow-x-hidden bg-white text-[#12233B]"
    >
      <SidebarSkeleton />
      <main className="min-w-0 flex-1 bg-[#F8FAFC] px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1120px]">
          <header className="mb-6 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#E2E8F0] motion-safe:animate-pulse lg:hidden" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-20 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
              <div className="h-8 w-52 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
            </div>
            <div className="hidden h-9 w-36 rounded-full bg-[#E2E8F0] motion-safe:animate-pulse sm:block" />
          </header>

          <section
            aria-hidden="true"
            className="rounded-[26px] border border-[#E2E8F0] bg-white p-4 sm:p-6"
          >
            <ul className="divide-y divide-[#EEF2F6]">
              {[0, 1, 2, 3, 4].map((row) => (
                <li
                  key={row}
                  className="flex items-center justify-between gap-4 px-2 py-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="h-11 w-11 shrink-0 rounded-xl bg-[#E2E8F0] motion-safe:animate-pulse" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-44 max-w-full rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                      <div className="h-3 w-72 max-w-full rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="space-y-2">
                      <div className="ml-auto h-4 w-24 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                      <div className="ml-auto h-3 w-16 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                    </div>
                    <div className="h-4 w-4 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}

export function ReviewDraftLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat tinjauan kontrak"
      className="flex min-h-screen w-full bg-white text-[#12233B]"
    >
      <SidebarSkeleton />
      <main className="min-w-0 flex-1 bg-[#F8FAFC] px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1120px] space-y-6">
          <header className="space-y-2">
            <div className="h-3 w-36 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
            <div className="h-8 w-64 max-w-full rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
          </header>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_420px]">
            <section
              aria-hidden="true"
              className="space-y-4 rounded-[26px] border border-[#E2E8F0] bg-white p-5"
            >
              <div className="h-6 w-56 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="h-36 rounded-[18px] bg-[#E2E8F0] motion-safe:animate-pulse" />
                <div className="h-36 rounded-[18px] bg-[#E2E8F0] motion-safe:animate-pulse" />
              </div>
              <div className="h-40 rounded-[18px] bg-[#E2E8F0] motion-safe:animate-pulse" />
            </section>
            <section
              aria-hidden="true"
              className="space-y-4 rounded-[26px] border border-[#E2E8F0] bg-white p-5"
            >
              <div className="h-6 w-52 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="space-y-2 border-b border-[#E2E8F0] pb-3">
                  <div className="h-3 w-28 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                  <div className="h-4 w-full rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
