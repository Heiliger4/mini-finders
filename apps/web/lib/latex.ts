"use client";

// Typesets LaTeX into a PDF inside the browser, with BusyTeX (pdfTeX in WebAssembly) running in a
// worker. The engine and the trimmed TeX pack are in /public/latex; see scripts/latex-pack.
// The first PDF downloads about 40 MB, which the browser then keeps.

const BASE = "/latex/";
const PACK = `${BASE}texlive-resume.js`;

type Reply = { print?: string; initialized?: unknown; exception?: string; pdf?: Uint8Array | null; log?: string; exit_code?: number };

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
// One compile at a time: the engine has a single file system.
let queue: Promise<unknown> = Promise.resolve();

function start() {
  if (ready) return ready;
  ready = new Promise<void>((resolve, reject) => {
    const w = new Worker(`${BASE}busytex_worker.js`);
    worker = w;
    const onInit = ({ data }: MessageEvent<Reply>) => {
      if (data.initialized) {
        w.removeEventListener("message", onInit);
        resolve();
      } else if (data.exception) {
        w.removeEventListener("message", onInit);
        reject(new Error(data.exception));
      }
    };
    w.addEventListener("message", onInit);
    w.addEventListener("error", (e) => reject(new Error(e.message || "The LaTeX engine could not start.")));
    w.postMessage({ busytex_wasm: `${BASE}busytex.wasm`, busytex_js: `${BASE}busytex.js`, preload_data_packages_js: [PACK], data_packages_js: [PACK], texmf_local: [], preload: true, verbose: "silent", driver: "pdftex_bibtex8" });
  }).catch((err) => {
    // Let the next try start afresh.
    worker?.terminate();
    worker = null;
    ready = null;
    throw err;
  });
  return ready;
}

/** Starts downloading the engine early, for instance when a resume is opened. */
export function warmLatex() {
  void start().catch(() => undefined);
}

/** The PDF of a LaTeX document. Throws with the end of the log when LaTeX fails. */
export function compileLatex(tex: string): Promise<Uint8Array> {
  const job = queue.then(async () => {
    await start();
    const w = worker!;
    return new Promise<Uint8Array>((resolve, reject) => {
      const onMessage = ({ data }: MessageEvent<Reply>) => {
        if (data.print !== undefined || data.initialized) return;
        w.removeEventListener("message", onMessage);
        if (data.exception) return reject(new Error(data.exception));
        if (data.exit_code === 0 && data.pdf) return resolve(data.pdf);
        const why = data.log?.match(/^! .*$/m)?.[0] ?? "LaTeX stopped with an error.";
        reject(new Error(why));
      };
      w.addEventListener("message", onMessage);
      w.postMessage({ files: [{ path: "main.tex", contents: tex }], main_tex_path: "main.tex", bibtex: false, verbose: "silent", driver: "pdftex_bibtex8", data_packages_js: [PACK] });
    });
  });
  queue = job.catch(() => undefined);
  return job;
}

export function pdfToBase64(pdf: Uint8Array) {
  let s = "";
  for (let i = 0; i < pdf.length; i += 0x8000) s += String.fromCharCode.apply(null, Array.from(pdf.subarray(i, i + 0x8000)));
  return btoa(s);
}
