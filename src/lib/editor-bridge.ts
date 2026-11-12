/**
 * The site's side of the admin's visual editor. Runs only in editor mode (Draft Mode), inside
 * the admin's iframe. It:
 *  - finds the texts carrying editor markers (see editor-markers.ts) and the page's photos,
 *  - outlines a text or photo on hover and tells the admin which one was clicked,
 *  - shows the admin's unsaved edits live (new text as it is typed, a new photo once uploaded),
 *  - keeps links and forms from navigating away from the page being edited.
 *
 * It never changes the page while it loads: the markers stay in the text (they are invisible)
 * and the page is only changed when the admin edits something, long after React has hydrated.
 *
 * Messages (window.postMessage):
 *   site → admin  { source: "campbali-site",  type: "ready" | "paths", paths }
 *                 { source: "campbali-site",  type: "select", path }
 *   admin → site  { source: "campbali-admin", type: "labels", labels }
 *                 { source: "campbali-admin", type: "images", images: { [path]: address shown now } }
 *                 { source: "campbali-admin", type: "apply", values }
 *                 { source: "campbali-admin", type: "select", path | null, scroll? }
 */
import { findMarked, hasMarkers, replaceMarked } from "./editor-markers";

/** Something editable under the pointer: a marked text or a page photo. */
type Hit = { path: string; key: Text | HTMLImageElement; rect: () => DOMRect };

const NOT_EDITABLE = new Set(["TITLE", "SCRIPT", "STYLE", "NOSCRIPT", "OPTION", "TEXTAREA"]);

export function startEditorBridge(adminOrigin: string): () => void {
  // Opened normally (not inside the admin) while the editor cookie is still set:
  // leave editor mode and reload, so the page is exactly what visitors see.
  if (window.parent === window) {
    fetch("/api/editor/exit", { method: "POST" }).then((res) => res.ok && window.location.reload());
    return () => {};
  }

  const nodesByPath = new Map<string, Set<Text>>();
  const imagesByPath = new Map<string, Set<HTMLImageElement>>();
  const imageAddresses = new Map<string, string>(); // photo path → address the page was rendered with
  const values = new Map<string, string>(); // the admin's current text or photo address per path
  const labels = new Map<string, string>();
  let hovered: Hit | null = null;
  let selected: string | null = null;
  let connected = false;

  const post = (message: Record<string, unknown>) => window.parent.postMessage({ source: "campbali-site", ...message }, adminOrigin);
  const allPaths = () => [...nodesByPath.keys(), ...imagesByPath.keys()];

  // ---------- Finding texts ----------

  function track(node: Text) {
    const raw = node.nodeValue ?? "";
    if (!hasMarkers(raw) || NOT_EDITABLE.has(node.parentElement?.tagName ?? "")) return;
    for (const marked of findMarked(raw)) {
      if (!nodesByPath.has(marked.path)) nodesByPath.set(marked.path, new Set());
      nodesByPath.get(marked.path)!.add(node);
    }
    // A re-render brings back the saved text; show the admin's edit instead.
    renderText(node);
  }

  /** Puts the admin's text into a node. Changes nothing unless the text differs. */
  function renderText(node: Text) {
    if (!connected) return;
    const raw = node.nodeValue ?? "";
    const next = replaceMarked(raw, values);
    if (next !== raw) node.nodeValue = next;
  }

  // ---------- Finding photos ----------

  /** The address an <img> shows: next/image serves "/_next/image?url=<address>&w=…". */
  function addressOf(img: HTMLImageElement) {
    const src = img.getAttribute("src");
    if (!src) return null;
    const url = new URL(src, window.location.href);
    return url.pathname === "/_next/image" ? url.searchParams.get("url") : src;
  }

  function trackImage(img: HTMLImageElement) {
    const address = addressOf(img);
    for (const [path, expected] of imageAddresses) {
      if (address !== expected) continue;
      if (!imagesByPath.has(path)) imagesByPath.set(path, new Set());
      imagesByPath.get(path)!.add(img);
      renderImage(img, path);
    }
  }

  // How each photo looked before the admin changed it, to put it back exactly.
  const originals = new WeakMap<HTMLImageElement, Record<"src" | "srcset" | "sizes", string | null>>();

  /** Shows the admin's photo, straight from its address (no resizing while editing). */
  function renderImage(img: HTMLImageElement, path: string) {
    const value = values.get(path);
    if (!value) return;
    if (value === imageAddresses.get(path)) {
      // Back to the photo the page was rendered with.
      const original = originals.get(img);
      if (!original) return;
      for (const [name, attribute] of Object.entries(original)) {
        if (attribute === null) img.removeAttribute(name);
        else img.setAttribute(name, attribute);
      }
      originals.delete(img);
      return;
    }
    const next = new URL(value, window.location.origin).href;
    if (img.src === next) return;
    if (!originals.has(img)) originals.set(img, { src: img.getAttribute("src"), srcset: img.getAttribute("srcset"), sizes: img.getAttribute("sizes") });
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.src = next;
  }

  function scan(root: Node) {
    if (root.nodeType === Node.TEXT_NODE) return track(root as Text);
    if (!(root instanceof Element)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) track(node as Text);
    if (root instanceof HTMLImageElement) trackImage(root);
    root.querySelectorAll("img").forEach(trackImage);
  }

  // ---------- Outlines ----------

  const host = document.createElement("div");
  host.setAttribute("data-editor-overlay", "");
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>
    .box { position: fixed; pointer-events: none; z-index: 2147483646; border-radius: 4px; box-sizing: border-box; }
    .hover { border: 2px dashed #c9a961; background: rgb(201 169 97 / 0.08); }
    .selected { border: 2px solid #2f5d43; background: rgb(47 93 67 / 0.08); }
    .photo.hover { border-width: 3px; background: rgb(201 169 97 / 0.12); }
    .photo.selected { border-width: 3px; background: none; }
    .tag { position: fixed; pointer-events: none; z-index: 2147483647; font: 500 11px/1 system-ui, sans-serif;
      padding: 4px 6px; border-radius: 4px; white-space: nowrap; color: #fff; }
    .tag.hover { background: #8a6d2c; } .tag.selected { background: #2f5d43; }
  </style><div id="layer"></div>`;
  const layer = shadow.getElementById("layer")!;

  function rangeOf(node: Text, start: number, end: number) {
    const range = document.createRange();
    range.setStart(node, Math.min(start, node.length));
    range.setEnd(node, Math.min(end, node.length));
    return range;
  }

  /** On-screen rectangles of a text or photo; photos are clipped to the visible window. */
  function rectsFor(path: string) {
    const rects: DOMRect[] = [];
    for (const node of nodesByPath.get(path) ?? []) {
      if (!node.isConnected) continue;
      for (const marked of findMarked(node.nodeValue ?? "")) {
        if (marked.path !== path) continue;
        const rect = rangeOf(node, marked.start, marked.end).getBoundingClientRect();
        if (rect.width || rect.height) rects.push(rect);
      }
    }
    for (const img of imagesByPath.get(path) ?? []) if (img.isConnected) rects.push(visible(img.getBoundingClientRect()));
    return rects;
  }

  const visible = (rect: DOMRect) => {
    const left = Math.max(rect.left, 4);
    const top = Math.max(rect.top, 4);
    return new DOMRect(left, top, Math.min(rect.right, window.innerWidth - 4) - left, Math.min(rect.bottom, window.innerHeight - 4) - top);
  };

  function draw() {
    layer.textContent = "";
    const add = (rect: DOMRect, kind: "hover" | "selected", photo: boolean, label?: string) => {
      if (rect.width <= 0 || rect.height <= 0) return;
      const box = document.createElement("div");
      box.className = `box ${kind}${photo ? " photo" : ""}`;
      const pad = photo ? 0 : 4;
      Object.assign(box.style, { left: `${rect.left - pad}px`, top: `${rect.top - pad + 1}px`, width: `${rect.width + pad * 2}px`, height: `${rect.height + pad * 2 - 2}px` });
      layer.appendChild(box);
      if (label) {
        const tag = document.createElement("div");
        tag.className = `tag ${kind}`;
        tag.textContent = label;
        const top = photo ? rect.top + 8 : rect.top - 26 < 4 ? rect.bottom + 6 : rect.top - 26;
        Object.assign(tag.style, { left: `${Math.max(4, rect.left + (photo ? 8 : -4))}px`, top: `${top}px` });
        layer.appendChild(tag);
      }
    };
    const isPhoto = (path: string) => imagesByPath.has(path);
    if (selected) rectsFor(selected).forEach((rect, i) => add(rect, "selected", isPhoto(selected!), i === 0 ? labels.get(selected!) : undefined));
    if (hovered && hovered.path !== selected && hovered.key.isConnected) {
      const photo = isPhoto(hovered.path);
      add(photo ? visible(hovered.rect()) : hovered.rect(), "hover", photo, labels.get(hovered.path) ?? (photo ? "Click to change the photo" : "Click to edit"));
    }
  }

  let frame = 0;
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };

  // ---------- Pointer ----------

  function textAt(x: number, y: number): Hit | null {
    // Which text node is under the pointer; the marked parts of it are checked below.
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null };
    const node = doc.caretPositionFromPoint ? doc.caretPositionFromPoint(x, y)?.offsetNode : document.caretRangeFromPoint?.(x, y)?.startContainer;
    if (!node || node.nodeType !== Node.TEXT_NODE || !hasMarkers(node.nodeValue ?? "")) return null;
    const text = node as Text;
    for (const marked of findMarked(text.nodeValue ?? "")) {
      // The caret is only "nearest", so check the point really is over this text.
      for (const rect of rangeOf(text, marked.start, marked.end).getClientRects()) {
        if (x >= rect.left - 2 && x <= rect.right + 2 && y >= rect.top - 2 && y <= rect.bottom + 2)
          return { path: marked.path, key: text, rect: () => rangeOf(text, marked.start, marked.end).getBoundingClientRect() };
      }
    }
    return null;
  }

  /** A page photo under the pointer, even when text or a gradient lies on top of it. */
  function photoAt(x: number, y: number): Hit | null {
    for (const element of document.elementsFromPoint(x, y)) {
      if (!(element instanceof HTMLImageElement)) continue;
      for (const [path, images] of imagesByPath) if (images.has(element)) return { path, key: element, rect: () => element.getBoundingClientRect() };
    }
    return null;
  }

  const hitTest = (x: number, y: number) => textAt(x, y) ?? photoAt(x, y);

  const onMove = (event: PointerEvent) => {
    const hit = hitTest(event.clientX, event.clientY);
    document.documentElement.style.cursor = hit ? "pointer" : "";
    if (hit?.path !== hovered?.path || hit?.key !== hovered?.key) {
      hovered = hit;
      redraw();
    }
  };

  const onClick = (event: MouseEvent) => {
    const hit = hitTest(event.clientX, event.clientY);
    if (hit) {
      event.preventDefault();
      event.stopPropagation();
      selected = hit.path;
      post({ type: "select", path: hit.path });
      redraw();
      return;
    }
    // Stay on the page being edited: links don't navigate in the editor.
    if ((event.target as Element | null)?.closest?.("a[href]")) event.preventDefault();
  };

  const onSubmit = (event: Event) => event.preventDefault();

  // ---------- Messages from the admin ----------

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== adminOrigin || event.data?.source !== "campbali-admin") return;
    const data = event.data as {
      type: string
      labels?: Record<string, string>
      images?: Record<string, string>
      values?: Record<string, string>
      path?: string | null
      scroll?: boolean
    };
    if (data.type === "labels" && data.labels) {
      for (const [path, label] of Object.entries(data.labels)) labels.set(path, label);
    }
    if (data.type === "images" && data.images) {
      const before = imagesByPath.size;
      for (const [path, address] of Object.entries(data.images)) if (!imageAddresses.has(path)) imageAddresses.set(path, address);
      document.querySelectorAll("img").forEach(trackImage);
      if (imagesByPath.size !== before) post({ type: "paths", paths: allPaths() });
    }
    if (data.type === "apply" && data.values) {
      const texts = new Set<Text>();
      for (const [path, value] of Object.entries(data.values)) {
        if (values.get(path) === value) continue;
        values.set(path, value);
        nodesByPath.get(path)?.forEach((node) => texts.add(node));
        imagesByPath.get(path)?.forEach((img) => renderImage(img, path));
      }
      texts.forEach(renderText);
    }
    if (data.type === "select") {
      selected = data.path ?? null;
      if (selected && data.scroll) {
        const text = [...(nodesByPath.get(selected) ?? [])].find((node) => node.isConnected)?.parentElement;
        const photo = [...(imagesByPath.get(selected) ?? [])].find((img) => img.isConnected);
        (text ?? photo)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }
    redraw();
  };

  // ---------- Start, once the page has finished loading and hydrating ----------

  let pathsTimer = 0;
  const observer = new MutationObserver((mutations) => {
    const before = nodesByPath.size + imagesByPath.size;
    for (const mutation of mutations) {
      if (mutation.type === "childList") mutation.addedNodes.forEach((node) => node !== host && scan(node));
      else track(mutation.target as Text);
    }
    // Texts that appear later (e.g. the phone menu opening) are reported to the admin.
    if (nodesByPath.size + imagesByPath.size !== before) {
      clearTimeout(pathsTimer);
      pathsTimer = window.setTimeout(() => post({ type: "paths", paths: allPaths() }), 150);
    }
    redraw();
  });

  let cancelled = false;
  const whenIdle = () =>
    new Promise<void>((resolve) => {
      const idle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(() => resolve(), { timeout: 1500 }) : setTimeout(resolve, 300));
      if (document.readyState === "complete") idle();
      else window.addEventListener("load", idle, { once: true });
    });

  whenIdle().then(() => {
    if (cancelled) return;
    connected = true;
    scan(document.body);
    document.documentElement.appendChild(host);
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", onSubmit, true);
    window.addEventListener("scroll", redraw, { capture: true, passive: true });
    window.addEventListener("resize", redraw);
    post({ type: "ready", paths: allPaths() });
  });
  window.addEventListener("message", onMessage);

  return () => {
    cancelled = true;
    observer.disconnect();
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("submit", onSubmit, true);
    window.removeEventListener("message", onMessage);
    window.removeEventListener("scroll", redraw, true);
    window.removeEventListener("resize", redraw);
    host.remove();
    document.documentElement.style.cursor = "";
  };
}
