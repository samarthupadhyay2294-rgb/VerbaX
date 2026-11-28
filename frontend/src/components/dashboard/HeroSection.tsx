export default function HeroSection() {
  return (
    <section className="relative overflow-hidden rounded-card border border-border/60 bg-gradient-to-br from-white via-white to-secondary/40 p-6 shadow-card sm:p-8">
      <div className="relative z-10 max-w-2xl">
        <p className="inline-flex items-center rounded-full border border-electric/15 bg-electric/5 px-3 py-1 text-xs font-semibold tracking-wide text-electric sm:text-sm">
          Translate Without Limits.
        </p>
        <div className="mt-4 flex items-center gap-3 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy shadow-card ring-1 ring-navy/10 sm:h-14 sm:w-14">
            <img src="/verbax-mark.svg" alt="" aria-hidden="true" className="h-7 w-7 sm:h-8 sm:w-8" width={32} height={32} />
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
            Verba<span className="bg-gradient-to-r from-electric via-cyan-accent to-violet bg-clip-text text-transparent">X</span>
          </h2>
        </div>
        <p className="mt-3 max-w-xl text-base text-muted-foreground sm:text-lg">
          Translate Without Limits.
        </p>
      </div>

      {/* Decorative world-map dots + language swap illustration */}
      <div
        className="pointer-events-none absolute right-0 top-0 hidden h-full w-[45%] md:block"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 420 260"
          className="h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="hero-glow" cx="0" cy="0" r="1" gradientTransform="translate(220 130) scale(160 120)" gradientUnits="userSpaceOnUse">
              <stop stopColor="#2563EB" stopOpacity="0.12" />
              <stop offset="1" stopColor="#2563EB" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="220" cy="130" rx="170" ry="110" fill="url(#hero-glow)" />
          {/* dotted world map silhouette */}
          {[
            [90,80],[110,75],[130,72],[150,78],[170,85],[190,80],[210,75],[230,78],[250,82],[270,88],[290,85],[310,80],[330,85],
            [100,100],[120,95],[140,92],[160,98],[180,105],[200,100],[220,95],[240,98],[260,102],[280,108],[300,105],[320,100],
            [110,120],[130,115],[150,112],[170,118],[190,125],[210,120],[230,115],[250,118],[270,122],[290,125],[310,120],
            [120,140],[140,135],[160,132],[180,138],[200,145],[220,140],[240,135],[260,138],[280,142],[300,140],
            [130,160],[150,155],[170,152],[190,158],[210,165],[230,160],[250,155],[270,158],[290,160],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2" fill="#2563EB" opacity={0.18 + (i % 5) * 0.04} />
          ))}
          {/* swap illustration */}
          <rect x="258" y="96" width="52" height="52" rx="14" fill="white" stroke="#E2E8F0" />
          <text x="284" y="129" textAnchor="middle" fontSize="24" fontWeight="700" fill="#2563EB">A</text>
          <rect x="328" y="118" width="52" height="52" rx="14" fill="white" stroke="#E2E8F0" />
          <text x="354" y="151" textAnchor="middle" fontSize="22" fontWeight="700" fill="#7C3AED">文</text>
          <path d="M312 122 C320 122 324 128 330 128" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
          <path d="M330 136 C324 136 320 142 312 142" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
          <path d="M327 124 L330 128 L327 132" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M315 132 L312 136 L315 140" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </section>
  )
}