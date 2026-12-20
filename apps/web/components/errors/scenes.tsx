// The moving picture on each error page. Styles are in globals.css ("Error pages"), and all of
// them hold still for people who ask for less motion. The unplugged cable is also drawn in
// public/offline.html, which has to work with no other file.

/** 404: the Finders lens stands in for the zero, still searching. */
export function SearchingScene() {
  return (
    <div aria-hidden className="flex select-none items-center justify-center font-serif text-[clamp(7rem,24vw,13rem)] font-semibold leading-none tracking-[-0.04em] text-primary-border dark:text-primary/30">
      <span>4</span>
      <svg viewBox="0 0 48 48" className="err-lens mx-[0.02em] size-[0.86em] text-primary" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="21" cy="21" r="14" strokeWidth="4" className="fill-background" />
        <path d="M31.5 31.5 42 42" strokeWidth="5.5" />
        <path d="M13.5 19.5a8 8 0 0 1 5.5-6" strokeWidth="2.4" opacity="0.45" />
      </svg>
      <span>4</span>
    </div>
  );
}

const ROWS = ["ERROR 500", "DELAYED  "];
const FILLER = "7KQ2XMB9RT4WZ8AH";

/** 500: an airport board that keeps rolling back to "Delayed". */
export function BoardScene() {
  return (
    <div aria-hidden className="mx-auto w-fit select-none rounded-xl bg-[#101b33] p-3 shadow-xl ring-1 ring-white/10 sm:p-4">
      {ROWS.map((row, r) => (
        <div key={row} className={r ? "mt-1.5 flex gap-1 sm:gap-1.5" : "flex gap-1 sm:gap-1.5"}>
          {[...row].map((ch, i) => (
            <span key={i} className="relative h-11 w-7 overflow-hidden rounded bg-[#1d2c4d] font-mono text-xl font-semibold text-white sm:h-16 sm:w-11 sm:text-3xl">
              <span className="err-roll block" style={{ animationDelay: `${(r * 4 + i) * 90}ms` }}>
                {[0, 1, 2, 3].map((n) => (
                  <span key={n} className="grid h-11 place-items-center text-white/60 sm:h-16">{ch === " " ? "" : FILLER[(i * 5 + r * 3 + n * 7) % FILLER.length]}</span>
                ))}
                <span className={r ? "grid h-11 place-items-center text-[#ffc65c] sm:h-16" : "grid h-11 place-items-center sm:h-16"}>{ch}</span>
              </span>
              <span className="absolute inset-x-0 top-1/2 h-px bg-black/50" />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Offline: a plug that nearly reaches its socket. */
export function UnpluggedScene() {
  return (
    <svg aria-hidden viewBox="0 0 360 150" className="mx-auto w-full max-w-sm text-primary" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <g className="err-plug">
        <path d="M-30 112C40 112 40 75 100 75h18" strokeWidth="6" />
        <rect x="118" y="53" width="36" height="44" rx="9" fill="currentColor" stroke="none" />
        <path d="M157 66h13M157 84h13" strokeWidth="6" />
      </g>
      <g className="err-spark text-amber" strokeWidth="4">
        <path d="M190 40V28M176 45l-8-9M204 45l8-9M190 110v12M176 105l-8 9M204 105l8 9" />
      </g>
      <path d="M390 38C320 38 320 75 262 75h-14" strokeWidth="6" className="text-muted-foreground/50" />
      <rect x="208" y="49" width="40" height="52" rx="10" fill="currentColor" stroke="none" className="text-muted-foreground/50" />
    </svg>
  );
}
