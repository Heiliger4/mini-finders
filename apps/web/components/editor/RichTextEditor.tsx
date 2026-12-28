"use client";

import { useRef, useState, useEffect } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { Bold, Italic, Underline, Strikethrough, Code, Heading1, Heading2, Heading3, List, ListOrdered, Quote, AlignLeft, AlignCenter, AlignRight, Link as LinkIcon, Image as ImageIcon, Table as TableIcon, Minus, RotateCcw, RotateCw, RemoveFormatting, ExternalLink, Pencil, Unlink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function RichTextEditor({
  value,
  onChange,
  className,
  placeholder = "Write guide content, insert tables, images, and formatting...",
  linkify = false,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  /** Web addresses typed or pasted become links, and a click on a link opens it in a new tab. */
  linkify?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Where the cursor was when a link, image or table box opened: the box takes the focus away.
  const saved = useRef<Range | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // The link under the pointer or the cursor, with an Open button under it (linkify only).
  const [shownLink, setShownLink] = useState<{ href: string; top: number; left: number } | null>(null);
  // The link the buttons under it act on, and the one the link box is changing (none when adding).
  const linkEl = useRef<HTMLAnchorElement | null>(null);
  const editing = useRef<HTMLAnchorElement | null>(null);
  const [editingLink, setEditingLink] = useState(false);

  function showLink(a: HTMLAnchorElement | null | undefined) {
    if (!linkify) return;
    const wrap = box.current?.getBoundingClientRect();
    if (!a?.href || !wrap) return setShownLink(null);
    linkEl.current = a;
    const r = a.getBoundingClientRect();
    setShownLink({ href: a.href, top: r.bottom - wrap.top + 4, left: Math.max(8, Math.min(r.left - wrap.left, wrap.width - 260)) });
  }

  /** The link the cursor is in, if any. */
  function linkAtCursor() {
    const node = window.getSelection()?.anchorNode;
    const el = node && (node.nodeType === 1 ? (node as HTMLElement) : node.parentElement);
    const a = el?.closest("a");
    return a && ref.current?.contains(a) ? a : null;
  }
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  // Sync value to innerHTML when not focused or initially
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || "";
      updateStats();
      if (linkify && linkAddresses(ref.current)) handleInput();
    }
  }, [value]);

  function remember() {
    const sel = window.getSelection();
    saved.current = sel && sel.rangeCount && ref.current?.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.getRangeAt(0).cloneRange() : null;
  }

  /** Puts the cursor back where it was before a box opened, or at the end. Returns the text that was selected. */
  function restore() {
    const el = ref.current;
    if (!el) return "";
    el.focus();
    const sel = window.getSelection();
    if (!sel) return "";
    sel.removeAllRanges();
    const range = saved.current && el.contains(saved.current.commonAncestorContainer) ? saved.current : null;
    if (range) sel.addRange(range);
    else {
      const end = document.createRange();
      end.selectNodeContents(el);
      end.collapse(false);
      sel.addRange(end);
    }
    saved.current = null;
    return range?.toString() ?? "";
  }

  function updateStats() {
    if (!ref.current) return;
    const text = ref.current.innerText || "";
    setCharCount(text.length);
    const words = text.trim().split(/\s+/).filter(Boolean);
    setWordCount(text.trim() ? words.length : 0);
  }

  function handleInput() {
    if (!ref.current) return;
    const html = ref.current.innerHTML;
    onChange(html);
    updateStats();
  }

  function exec(command: string, value: string | undefined = undefined) {
    document.execCommand(command, false, value);
    handleInput();
  }

  // Upload image to server
  async function handleImageUpload(file: File) {
    // Remember where the cursor was, so the image lands there once the upload finishes.
    const sel = window.getSelection();
    const saved =
      sel && sel.rangeCount && ref.current?.contains(sel.getRangeAt(0).commonAncestorContainer)
        ? sel.getRangeAt(0).cloneRange()
        : null;
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { url } = await api<{ url: string }>("/uploads/image?kind=content", {
        method: "POST",
        body: fd,
      });
      ref.current?.focus();
      const now = window.getSelection();
      if (now) {
        now.removeAllRanges();
        if (saved) now.addRange(saved);
        else if (ref.current) {
          const end = document.createRange();
          end.selectNodeContents(ref.current);
          end.collapse(false);
          now.addRange(end);
        }
      }
      exec("insertImage", url);
      handleInput();
      toast.success("Image uploaded!");
    } catch {
      toast.error("Could not upload image");
    }
  }

  /** Opens the link box filled in with the link under the buttons, to change its address or text. */
  function editLink() {
    const a = linkEl.current;
    if (!a || !ref.current?.contains(a)) return;
    editing.current = a;
    setEditingLink(true);
    setLinkUrl(a.getAttribute("href") ?? "");
    setLinkText(a.textContent ?? "");
    setShownLink(null);
    setLinkModalOpen(true);
  }

  /** Keeps the words and takes the link off them. */
  function removeLink() {
    const a = linkEl.current;
    if (!a || !ref.current?.contains(a)) return;
    a.replaceWith(document.createTextNode(a.textContent ?? ""));
    linkEl.current = null;
    setShownLink(null);
    handleInput();
  }

  function closeLinkBox() {
    setLinkModalOpen(false);
    setLinkUrl("");
    setLinkText("");
    editing.current = null;
    setEditingLink(false);
  }

  function insertLinkSubmit() {
    const typed = linkUrl.trim();
    if (!typed) return;
    const url = /^(https?:\/\/|mailto:)/i.test(typed) ? typed : `https://${typed}`;
    const old = editing.current;
    if (old && ref.current?.contains(old)) {
      old.href = url;
      old.textContent = linkText.trim() || old.textContent || url;
      handleInput();
      closeLinkBox();
      return;
    }
    const selected = restore();
    const label = linkText.trim() || selected.trim() || url;
    // Put in by hand: the browser's own insert would wrap the following text in a fixed colour.
    const sel = window.getSelection();
    if (sel?.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.className = "text-primary underline";
      a.textContent = label;
      const gap = document.createTextNode("\u00a0");
      range.insertNode(gap);
      range.insertNode(a);
      range.setStartAfter(gap);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
      handleInput();
    }
    closeLinkBox();
  }

  function insertImageSubmit() {
    if (!imageUrl.trim()) return;
    const url = /^https?:\/\//i.test(imageUrl) ? imageUrl : `https://${imageUrl}`;
    restore();
    exec("insertImage", url);
    setImageModalOpen(false);
    setImageUrl("");
  }

  function insertTableSubmit() {
    const rows = Math.max(1, Math.min(20, tableRows));
    const cols = Math.max(1, Math.min(10, tableCols));

    let html = `<div className="my-4 overflow-x-auto"><table class="w-full border-collapse border border-border my-2 text-sm"><thead><tr class="bg-muted/60 font-bold">`;
    for (let c = 0; c < cols; c++) {
      html += `<th class="border border-border/80 p-2 text-left">Header ${c + 1}</th>`;
    }
    html += `</tr></thead><tbody>`;
    for (let r = 0; r < rows; r++) {
      html += `<tr>`;
      for (let c = 0; c < cols; c++) {
        html += `<td class="border border-border/60 p-2">Data ${r + 1}-${c + 1}</td>`;
      }
      html += `</tr>`;
    }
    html += `</tbody></table></div><p><br></p>`;

    restore();
    exec("insertHTML", html);
    setTableModalOpen(false);
  }

  return (
    <div ref={box} className={cn("relative rounded-2xl border border-border/80 bg-card overflow-hidden shadow-sm flex flex-col", className)}>
      {/* RICH TOOLBAR HEADER */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border/60 bg-muted/40 p-2">
        {/* Formatting group */}
        <div className="flex items-center gap-0.5 border-r border-border/60 pr-1.5 mr-1">
          <ToolBtn title="Bold (Ctrl+B)" onClick={() => exec("bold")} icon={<Bold className="size-3.5" />} />
          <ToolBtn title="Italic (Ctrl+I)" onClick={() => exec("italic")} icon={<Italic className="size-3.5" />} />
          <ToolBtn title="Underline (Ctrl+U)" onClick={() => exec("underline")} icon={<Underline className="size-3.5" />} />
          <ToolBtn title="Strikethrough" onClick={() => exec("strikeThrough")} icon={<Strikethrough className="size-3.5" />} />
          <ToolBtn title="Inline Code" onClick={() => exec("code")} icon={<Code className="size-3.5" />} />
        </div>

        {/* Headings group */}
        <div className="flex items-center gap-0.5 border-r border-border/60 pr-1.5 mr-1">
          <ToolBtn title="Heading 1" onClick={() => exec("formatBlock", "<h1>")} icon={<Heading1 className="size-3.5" />} />
          <ToolBtn title="Heading 2" onClick={() => exec("formatBlock", "<h2>")} icon={<Heading2 className="size-3.5" />} />
          <ToolBtn title="Heading 3" onClick={() => exec("formatBlock", "<h3>")} icon={<Heading3 className="size-3.5" />} />
          <ToolBtn title="Paragraph" onClick={() => exec("formatBlock", "<p>")} label="P" />
        </div>

        {/* Lists & Alignment */}
        <div className="flex items-center gap-0.5 border-r border-border/60 pr-1.5 mr-1">
          <ToolBtn title="Bullet List" onClick={() => exec("insertUnorderedList")} icon={<List className="size-3.5" />} />
          <ToolBtn title="Numbered List" onClick={() => exec("insertOrderedList")} icon={<ListOrdered className="size-3.5" />} />
          <ToolBtn title="Blockquote" onClick={() => exec("formatBlock", "<blockquote>")} icon={<Quote className="size-3.5" />} />
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 border-r border-border/60 pr-1.5 mr-1">
          <ToolBtn title="Align Left" onClick={() => exec("justifyLeft")} icon={<AlignLeft className="size-3.5" />} />
          <ToolBtn title="Align Center" onClick={() => exec("justifyCenter")} icon={<AlignCenter className="size-3.5" />} />
          <ToolBtn title="Align Right" onClick={() => exec("justifyRight")} icon={<AlignRight className="size-3.5" />} />
        </div>

        {/* Inserts: Table, Image, Link */}
        <div className="flex items-center gap-0.5 border-r border-border/60 pr-1.5 mr-1">
          <ToolBtn title="Insert Table" onClick={() => { remember(); setTableModalOpen(true); }} icon={<TableIcon className="size-3.5 text-primary" />} label="Table" />
          <label className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-foreground hover:bg-primary-soft hover:text-primary transition cursor-pointer" title="Upload Image">
            <ImageIcon className="size-3.5 text-primary" />
            <span>Image</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) void handleImageUpload(e.target.files[0]);
              }}
            />
          </label>
          <ToolBtn title="Insert Image via URL" onClick={() => { remember(); setImageModalOpen(true); }} icon={<ImageIcon className="size-3.5" />} />
          <ToolBtn title="Insert Link" onClick={() => { remember(); editing.current = null; setEditingLink(false); setLinkModalOpen(true); }} icon={<LinkIcon className="size-3.5" />} />
          <ToolBtn title="Horizontal Divider" onClick={() => exec("insertHorizontalRule")} icon={<Minus className="size-3.5" />} />
        </div>

        {/* Undo/Redo & Clear */}
        <div className="flex items-center gap-0.5 ml-auto">
          <ToolBtn title="Undo" onClick={() => exec("undo")} icon={<RotateCcw className="size-3.5" />} />
          <ToolBtn title="Redo" onClick={() => exec("redo")} icon={<RotateCw className="size-3.5" />} />
          <ToolBtn title="Clear Formatting" onClick={() => exec("removeFormat")} icon={<RemoveFormatting className="size-3.5 text-urgent" />} />
        </div>
      </div>

      {/* EDITABLE CONTENT ZONE */}
      <div
        ref={ref}
        contentEditable
        onInput={handleInput}
        onPaste={(e) => {
          const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
          if (file) {
            e.preventDefault();
            void handleImageUpload(file);
            return;
          }
          // Pasted addresses become links once the paste has landed.
          if (linkify) setTimeout(() => ref.current && linkAddresses(ref.current) && handleInput(), 0);
        }}
        onBlur={() => {
          if (!linkify) return;
          if (ref.current && linkAddresses(ref.current)) handleInput();
          setTimeout(() => !linkAtCursor() && setShownLink(null), 150);
        }}
        onMouseOver={(e) => {
          const a = (e.target as HTMLElement).closest("a");
          if (a) showLink(a);
        }}
        onKeyUp={(e) => {
          if (linkify) showLink(linkAtCursor());
          // A typed address becomes a link when the word ends, and the cursor stays after it.
          if (!linkify || (e.key !== " " && e.key !== "Enter") || !ref.current) return;
          if (linkAddresses(ref.current, true)) handleInput();
        }}
        onClick={(e) => {
          if (!linkify) return;
          const a = (e.target as HTMLElement).closest("a");
          showLink(a ?? linkAtCursor());
          const sel = window.getSelection();
          // A click opens the link (dragging over it to select its text does not). Some browsers stop
          // a page opening tabs itself, so the Open button under the link always works too.
          if (a?.href && (!sel || sel.isCollapsed)) {
            e.preventDefault();
            const go = document.createElement("a");
            go.href = a.href;
            go.target = "_blank";
            go.rel = "noopener noreferrer";
            go.click();
          }
        }}
        onDrop={(e) => {
          const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
          if (file) {
            e.preventDefault();
            ref.current?.focus();
            void handleImageUpload(file);
          }
        }}
        className="prose dark:prose-invert max-w-none [&_a]:text-primary [&_a]:underline [&_a]:cursor-pointer [&_a]:break-all [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_li]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-xl min-h-[220px] p-4 text-sm text-foreground outline-none leading-relaxed focus:ring-0"
      />

      {/* FOOTER STATS BAR */}
      <div className="flex items-center justify-between border-t border-border/40 bg-muted/20 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>Words: <strong className="text-foreground">{wordCount}</strong></span>
          <span>Characters: <strong className="text-foreground">{charCount}</strong></span>
        </div>
        <span className="text-[11px] text-primary/80 font-bold">Rich Text & Table Editor Ready</span>
      </div>

      {linkify && shownLink && (
        <div
          contentEditable={false}
          onMouseDown={(e) => e.preventDefault()}
          style={{ top: shownLink.top, left: shownLink.left }}
          className="absolute z-20 flex max-w-[340px] items-center rounded-lg border border-border bg-card p-1 text-xs font-semibold shadow-md"
        >
          <a href={shownLink.href} target="_blank" rel="noopener noreferrer" onClick={() => setShownLink(null)} className="inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-primary hover:bg-primary-soft">
            <ExternalLink className="size-3.5 shrink-0" />
            <span className="truncate">Open {hostOf(shownLink.href)}</span>
          </a>
          <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
          <button type="button" onClick={editLink} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-foreground hover:bg-muted"><Pencil className="size-3.5" /> Edit</button>
          <button type="button" onClick={removeLink} title="Keep the words, remove the link" className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Unlink className="size-3.5" /> Remove</button>
        </div>
      )}

      {/* LINK MODAL */}
      <Dialog open={linkModalOpen} onOpenChange={(o) => (o ? setLinkModalOpen(true) : closeLinkBox())}>
        <DialogContent className="max-w-md rounded-2xl border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">{editingLink ? "Edit link" : "Insert Link"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-semibold mb-1 block">URL Address *</Label>
              <Input
                placeholder="https://example.com"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs font-semibold mb-1 block">Link Text (Optional)</Label>
              <Input
                placeholder="Click here"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
            <Button variant="muted" size="sm" onClick={closeLinkBox}>Cancel</Button>
            <Button size="sm" onClick={insertLinkSubmit}>{editingLink ? "Save link" : "Insert Link"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* IMAGE URL MODAL */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">Insert Image URL</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-semibold mb-1 block">Image URL Address *</Label>
              <Input
                placeholder="https://images.unsplash.com/photo-..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
            <Button variant="muted" size="sm" onClick={() => setImageModalOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={insertImageSubmit}>Insert Image</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* TABLE MODAL */}
      <Dialog open={tableModalOpen} onOpenChange={setTableModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">Insert Data Table</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label className="text-xs font-semibold mb-1 block">Number of Rows</Label>
              <Input
                type="number"
                min={1}
                max={20}
                value={tableRows}
                onChange={(e) => setTableRows(parseInt(e.target.value) || 1)}
              />
            </div>
            <div>
              <Label className="text-xs font-semibold mb-1 block">Number of Columns</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={tableCols}
                onChange={(e) => setTableCols(parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
            <Button variant="muted" size="sm" onClick={() => setTableModalOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={insertTableSubmit}>Insert Table</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ToolBtn({
  title,
  onClick,
  icon,
  label,
}: {
  title: string;
  onClick: () => void;
  icon?: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-muted-foreground hover:bg-primary-soft hover:text-primary transition cursor-pointer select-none"
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}

// A web address in plain text, without the full stop or bracket that may close the sentence.
const ADDRESS = /\b(?:https?:\/\/|www\.)[^\s<>"']+[^\s<>"'.,;:!?)\]}]/gi;
const HAS_ADDRESS = new RegExp(ADDRESS.source, "i");

/**
 * Turns web addresses in the editor's text into links, leaving text already in a link alone.
 * With keepCursor, only the text the cursor is in is changed, and the cursor ends up after the
 * new link. Returns whether anything changed.
 */
function linkAddresses(root: HTMLElement, keepCursor = false): boolean {
  const sel = window.getSelection();
  const caret = keepCursor && sel?.rangeCount ? sel.getRangeAt(0) : null;
  if (keepCursor && !caret) return false;
  const nodes: Text[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => ((n.parentElement?.closest("a, code, pre") ?? null) || !HAS_ADDRESS.test(n.nodeValue ?? "") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) nodes.push(n as Text);
  let changed = false;
  let after: { node: Text; offset: number } | null = null;
  for (const node of nodes) {
    if (caret && node !== caret.startContainer) continue;
    const text = node.nodeValue ?? "";
    // While typing, the address must be finished: followed by the space or line just typed.
    const upTo = caret ? caret.startOffset : text.length;
    const bit = document.createDocumentFragment();
    let last = 0;
    ADDRESS.lastIndex = 0;
    for (let m = ADDRESS.exec(text); m; m = ADDRESS.exec(text)) {
      if (m.index + m[0].length > upTo) break;
      bit.append(text.slice(last, m.index));
      const a = document.createElement("a");
      a.href = m[0].startsWith("www.") ? `https://${m[0]}` : m[0];
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.className = "text-primary underline";
      a.textContent = m[0];
      bit.append(a);
      last = m.index + m[0].length;
    }
    if (!last) continue;
    const rest = document.createTextNode(text.slice(last));
    bit.append(rest);
    node.replaceWith(bit);
    changed = true;
    if (caret) after = { node: rest, offset: upTo - last };
  }
  if (after && sel) {
    const r = document.createRange();
    r.setStart(after.node, Math.max(0, Math.min(after.offset, after.node.length)));
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
  }
  return changed;
}

function hostOf(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return "link";
  }
}
