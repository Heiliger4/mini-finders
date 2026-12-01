// Kanban boards (applications, professors, custom trackers): every column sits on one row
// and the row scrolls sideways, instead of wrapping into rows of three.

/** The row that holds the columns. */
export const BOARD_ROW_CLASS = "flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory sm:snap-none items-stretch";

/** A fixed-width column. Long columns scroll on their own (see BOARD_CARDS_CLASS). */
export const BOARD_COLUMN_CLASS =
  "w-72 sm:w-80 shrink-0 snap-start rounded-3xl border bg-card/60 p-3.5 backdrop-blur-xl flex flex-col min-h-[140px] sm:min-h-[380px] max-h-[75vh] transition-colors";

/** The list of cards inside a column. */
export const BOARD_CARDS_CLASS = "flex-1 space-y-3 overflow-y-auto pr-0.5";
