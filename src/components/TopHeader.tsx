export function TopHeader() {
  return (
    <header className="fixed left-0 right-0 top-0 z-30 h-[58px] border-b border-white/[0.06] bg-[#121212]/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-full max-w-[540px] items-center px-4">
        <div className="flex items-center gap-2.5">
          {/* 3-bar soundwave icon */}
          <svg
            width="22"
            height="22"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-white"
          >
            <rect x="2" y="5" width="2.2" height="6" rx="1.1" fill="currentColor" />
            <rect x="6.9" y="2" width="2.2" height="12" rx="1.1" fill="currentColor" />
            <rect x="11.8" y="4" width="2.2" height="8" rx="1.1" fill="currentColor" />
          </svg>
          <span className="text-xl font-bold tracking-tight text-white">
            UtaPick
          </span>
        </div>
      </div>
    </header>
  );
}
