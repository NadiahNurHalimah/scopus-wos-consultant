// Skeleton loading states ringan (CSS animate-pulse, mati otomatis saat prefers-reduced-motion)

function PulseBar({ className = '' }) {
  return <div className={`bg-slate-200/80 rounded-md animate-pulse ${className}`} aria-hidden="true" />;
}

/** Skeleton daftar layanan di Beranda (3 kolom) */
export function ServicesSkeleton({ count = 6 }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Memuat layanan">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-cream rounded-2xl p-6 border border-cream-dark space-y-4"
        >
          <PulseBar className="w-12 h-12 rounded-xl bg-teal-light/90" />
          <PulseBar className="h-5 w-3/4" />
          <div className="space-y-2">
            <PulseBar className="h-3.5 w-full" />
            <PulseBar className="h-3.5 w-5/6" />
            <PulseBar className="h-3.5 w-2/3" />
          </div>
          <div className="pt-2 border-t border-cream-dark/80">
            <PulseBar className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton daftar layanan admin (2 kolom) */
export function AdminServicesSkeleton({ count = 4 }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4" role="status" aria-label="Memuat daftar layanan">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-3">
          <div className="flex items-start justify-between gap-2">
            <PulseBar className="h-4 w-2/3" />
            <PulseBar className="h-5 w-20 rounded-full" />
          </div>
          <div className="space-y-2">
            <PulseBar className="h-3 w-full" />
            <PulseBar className="h-3 w-4/5" />
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <PulseBar className="h-4 w-24" />
            <div className="flex gap-2">
              <PulseBar className="h-4 w-14" />
              <PulseBar className="h-4 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton 4 kartu ringkasan Dashboard */
export function DashboardSummarySkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-8" role="status" aria-label="Memuat ringkasan">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="card !p-4 border-l-4 border-l-slate-200 flex items-center gap-3"
        >
          <PulseBar className="w-11 h-11 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <PulseBar className="h-3 w-20" />
            <PulseBar className="h-6 w-12" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton daftar konsultasi / pembayaran di Dashboard */
export function ConsultationListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Memuat daftar konsultasi">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-2">
              <PulseBar className="h-4 w-3/5" />
              <PulseBar className="h-3 w-28" />
            </div>
            <PulseBar className="h-6 w-28 rounded-full shrink-0" />
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100">
            <PulseBar className="h-3 w-32" />
            <PulseBar className="h-3 w-24" />
            <PulseBar className="h-3 w-20" />
            <PulseBar className="h-3 w-20 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton halaman detail konsultasi */
export function ConsultationDetailSkeleton() {
  return (
    <div className="min-h-screen bg-cream pt-20" role="status" aria-label="Memuat detail konsultasi">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <PulseBar className="h-5 w-24" />

        {/* Header & timeline card */}
        <div className="card space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2 flex-1 min-w-[200px]">
              <PulseBar className="h-7 w-3/4" />
              <PulseBar className="h-4 w-36" />
            </div>
            <PulseBar className="h-7 w-32 rounded-full" />
          </div>

          <div className="flex items-center gap-3 overflow-hidden py-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-2">
                  <PulseBar className="w-8 h-8 rounded-full" />
                  <PulseBar className="h-3 w-16" />
                </div>
                {i < 4 && <PulseBar className="hidden sm:block h-0.5 w-8" />}
              </div>
            ))}
          </div>
        </div>

        {/* Detail metadata card */}
        <div className="card space-y-4">
          <PulseBar className="h-5 w-40" />
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <PulseBar className="h-3 w-24" />
                <PulseBar className="h-4 w-44" />
              </div>
            ))}
          </div>
        </div>

        {/* Payment card */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="space-y-1.5">
              <PulseBar className="h-5 w-44" />
              <PulseBar className="h-3 w-64" />
            </div>
            <PulseBar className="h-6 w-28 rounded-full" />
          </div>
          <div className="bg-cream rounded-xl p-4 grid sm:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <PulseBar className="h-3 w-24" />
                <PulseBar className="h-5 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton panel pesan */
export function MessagesSkeleton() {
  return (
    <div className="space-y-4 py-2" role="status" aria-label="Memuat pesan">
      {[false, true, false].map((isRight, i) => (
        <div key={i} className={`flex flex-col ${isRight ? 'items-end' : 'items-start'} gap-1.5`}>
          <PulseBar className="h-3 w-36" />
          <PulseBar className={`h-14 rounded-2xl ${isRight ? 'w-3/5 bg-navy/15' : 'w-2/3'}`} />
        </div>
      ))}
    </div>
  );
}

/** Skeleton form pengaturan admin */
export function SettingsFormSkeleton() {
  return (
    <div className="card max-w-xl mx-auto space-y-5" role="status" aria-label="Memuat pengaturan">
      <div className="space-y-2">
        <PulseBar className="h-5 w-52" />
        <PulseBar className="h-3.5 w-3/4" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <PulseBar className="h-3.5 w-32" />
          <PulseBar className="h-11 w-full rounded-lg" />
        </div>
      ))}
      <PulseBar className="h-11 w-full rounded-lg" />
    </div>
  );
}

