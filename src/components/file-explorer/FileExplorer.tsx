"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Download, File, FilePlus2, Folder, FolderPlus, MoreHorizontal, Pencil, RefreshCw, Trash2, Upload } from "lucide-react";
import type { CloudEntry } from "@/types";
import { MAX_FILE_SIZE, validateUploadFile } from "@/lib/filesystem/paths";

interface FileExplorerProps {
  initialPath?: string;
  onOpenText?: (name: string, text: string) => void;
  onFileSystemChange?: () => void;
}

interface Listing { entries: CloudEntry[]; usedBytes?: number; quotaBytes?: number }

export default function FileExplorer({ initialPath = "", onOpenText, onFileSystemChange }: FileExplorerProps) {
  const [path, setPath] = useState(initialPath);
  const [listing, setListing] = useState<Listing>({ entries: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try {
      if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Dosyalar yüklenemedi.");
      const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`, { cache: "no-store" });
      const body = await response.json() as Listing & { error?: string };
      if (!response.ok) throw new Error(body.error || "Dosyalar yüklenemedi.");
      setListing(body);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Dosyalar yüklenemedi.");
    } finally { setBusy(false); }
  }, [path]);

  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);

  const upload = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_SIZE) { setError(`${file.name}: dosya başına 3 MB sınırı aşıldı.`); continue; }
      try {
        validateUploadFile(file.name, file.type);
      } catch (issue) {
        setError(issue instanceof Error ? issue.message : "Dosya türü desteklenmiyor.");
        continue;
      }
      const form = new FormData();
      form.set("file", file);
      form.set("path", [path, file.name].filter(Boolean).join("/"));
      setBusy(true); setError("");
      try {
        if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Dosya yüklenemedi.");
        const response = await fetch("/api/files", { method: "POST", body: form });
        const body = await response.json() as { error?: string };
        if (!response.ok) throw new Error(body.error || "Dosya yüklenemedi.");
        await refresh();
        onFileSystemChange?.();
      } catch (issue) {
        setError(issue instanceof Error ? issue.message : "Dosya yüklenemedi.");
      } finally { setBusy(false); }
    }
  };

  const openEntry = async (entry: CloudEntry) => {
    if (entry.kind === "folder") { setPath(entry.path); return; }
    if (entry.name.toLowerCase().endsWith(".txt")) {
      try {
        const response = await fetch(`/api/files/download?path=${encodeURIComponent(entry.path)}`);
        if (!response.ok) throw new Error("Metin dosyası açılamadı.");
        onOpenText?.(entry.name, await response.text());
      } catch (issue) { setError(issue instanceof Error ? issue.message : "Dosya açılamadı."); }
    } else {
      const anchor = document.createElement("a");
      anchor.href = `/api/files/download?path=${encodeURIComponent(entry.path)}`;
      anchor.download = entry.name;
      anchor.click();
    }
  };

  const createFolder = async () => {
    const name = window.prompt("Yeni klasör adı");
    if (!name) return;
    await mutate("/api/folders", "POST", { parent: path, name });
  };

  const mutate = async (url: string, method: string, payload: object) => {
    setError("");
    try {
      if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. İşlem tamamlanamadı.");
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || "İşlem tamamlanamadı.");
      await refresh();
      onFileSystemChange?.();
    } catch (issue) { setError(issue instanceof Error ? issue.message : "İşlem tamamlanamadı."); }
  };

  const crumbs = path ? path.split("/") : [];
  return <div
    className="explorer-app"
    onDragOver={(event) => event.preventDefault()}
    onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files); }}
  >
    <div className="explorer-toolbar">
      <button title="Üst klasöre git" disabled={!path} onClick={() => setPath(crumbs.slice(0, -1).join("/"))}><ArrowLeft size={16} /></button>
      <div className="path-crumbs"><button onClick={() => setPath("")}>Bulut alanı</button>{crumbs.map((crumb, index) => <span key={index}><ChevronRight size={13} /><button onClick={() => setPath(crumbs.slice(0, index + 1).join("/"))}>{crumb}</button></span>)}</div>
      <button title="Yenile" onClick={() => void refresh()}><RefreshCw size={15} /></button>
      <button title="Yeni klasör" onClick={() => void createFolder()}><FolderPlus size={16} /></button>
      <button title="Dosya yükle" className="upload-button" onClick={() => inputRef.current?.click()}><Upload size={15} /> Yükle</button>
      <input ref={inputRef} type="file" multiple hidden onChange={(event) => { if (event.target.files) void upload(event.target.files); event.target.value = ""; }} />
    </div>
    <div className="explorer-body">
      <aside className="explorer-sidebar">{["Masaüstü", "Belgeler", "Resimler"].map((item) => <button key={item} className={path === item ? "selected" : ""} onClick={() => setPath(item)}><Folder size={15} />{item}</button>)}</aside>
      <div className="explorer-content">
        <div className="explorer-columns"><span>Ad</span><span>Tür</span><span>Boyut</span></div>
        {listing.entries.map((entry) => {
          const Icon = entry.kind === "folder" ? Folder : entry.name.toLowerCase().endsWith(".pdf") ? FilePlus2 : File;
          return <div key={entry.path} className="file-entry" onDoubleClick={() => void openEntry(entry)}>
            <button className="entry-main" onClick={() => void openEntry(entry)}><Icon size={17} className={entry.kind === "folder" ? "folder-icon" : "file-icon"} /><span>{entry.name}</span></button>
            <span className="entry-meta">{entry.kind === "folder" ? "Klasör" : "Dosya"}</span>
            <span className="entry-meta">{entry.kind === "file" ? `${(entry.size / 1024).toFixed(entry.size < 10240 ? 1 : 0)} KB` : "—"}</span>
            <div className="entry-actions">
              <button title="Yeniden adlandır" onClick={() => {
                const name = window.prompt("Yeni ad", entry.name);
                if (name) void mutate("/api/folders", "PATCH", { path: entry.path, name });
              }}><Pencil size={13} /></button>
              {entry.kind === "file" && <a title="İndir" href={`/api/files/download?path=${encodeURIComponent(entry.path)}`} download={entry.name}><Download size={13} /></a>}
              <button title="Sil" onClick={() => {
                if (!window.confirm(`"${entry.name}" silinsin mi?`)) return;
                void mutate(entry.kind === "folder" ? "/api/folders" : "/api/files", "DELETE", { path: entry.path });
              }}><Trash2 size={13} /></button>
              <button className="entry-more" title="Diğer"><MoreHorizontal size={14} /></button>
            </div>
          </div>;
        })}
        {!busy && !listing.entries.length && <div className="empty-folder"><File size={23} /><span>Bu klasör boş</span><small>Dosya bırakın veya yükleyin</small></div>}
        {busy && <div className="explorer-loading">Dosyalar yükleniyor…</div>}
        {error && <div className="explorer-error">{error}</div>}
      </div>
    </div>
    <div className="explorer-status"><span>{listing.entries.length} öğe</span><span>{((listing.usedBytes || 0) / 1024 / 1024).toFixed(2)} / 20 MB kullanılıyor</span></div>
  </div>;
}
