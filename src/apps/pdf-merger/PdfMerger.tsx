"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, FilePlus2, Files, Save, Trash2 } from "lucide-react";
import type { AppProps } from "@/types";
import { mergePdfs } from "./merge-pdfs";

interface PdfItem { id: string; file: File }

export default function PdfMerger({ onSaveFile }: AppProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<PdfItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [mergedFile, setMergedFile] = useState<Blob | null>(null);
  const selectFiles = (selected: FileList | null) => {
    if (!selected) return;
    const valid = Array.from(selected).filter((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
    if (valid.length !== selected.length) setMessage("PDF dışındaki dosyalar seçime eklenmedi.");
    setFiles((current) => [...current, ...valid.map((file) => ({ id: crypto.randomUUID(), file }))]);
  };
  const move = (index: number, delta: number) => setFiles((current) => {
    const next = [...current]; const target = index + delta;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]]; return next;
  });
  const merge = async () => {
    setMessage("");
    if (files.length < 2) { setMessage("Birleştirmek için en az iki PDF seçin."); return; }
    setBusy(true);
    try {
      const saved = await mergePdfs(await Promise.all(files.map(({ file }) => file.arrayBuffer().then((buffer) => new Uint8Array(buffer)))));
      const blob = new Blob([new Uint8Array(saved).buffer as ArrayBuffer], { type: "application/pdf" });
      setMergedFile(blob);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = "cloud-desk-birlesik.pdf"; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("PDF başarıyla birleştirildi ve indirildi.");
    } catch (error) {
      setMessage(error instanceof Error ? `PDF işlenemedi: ${error.message}` : "PDF işlenemedi.");
    } finally { setBusy(false); }
  };
  return <div className="tool-app pdf-app">
    <header className="tool-heading"><span className="tool-mark pdf-mark"><Files size={17} /></span><div><h2>PDF Birleştirici</h2><p>Dosyalarınız bu cihazda işlenir</p></div></header>
    <button className="dropzone" onClick={() => inputRef.current?.click()}><FilePlus2 size={22} /><strong>PDF dosyaları ekle</strong><span>Birden fazla dosya seçebilirsiniz</span></button>
    <input ref={inputRef} className="visually-hidden" type="file" accept="application/pdf,.pdf" multiple onChange={(event) => selectFiles(event.target.files)} />
    <div className="pdf-list">{files.map(({ id, file }, index) => <div className="pdf-row" key={id}><span className="pdf-index">{String(index + 1).padStart(2, "0")}</span><div className="pdf-file-name"><strong>{file.name}</strong><small>{(file.size / 1024).toFixed(0)} KB</small></div><button title="Yukarı taşı" disabled={!index} onClick={() => move(index, -1)}><ArrowUp size={14} /></button><button title="Aşağı taşı" disabled={index === files.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /></button><button title="Kaldır" onClick={() => setFiles((all) => all.filter((item) => item.id !== id))}><Trash2 size={14} /></button></div>)}</div>
    <div className="pdf-footer"><span>{files.length} dosya seçildi</span><button className="primary-button" onClick={merge} disabled={busy || files.length < 2}><Download size={15} />{busy ? "Birleştiriliyor…" : "Birleştir ve indir"}</button></div>
    {message && <p className="status-message"><Save size={13} />{message}</p>}
    {mergedFile && <button className="secondary-button full-button" onClick={async () => {
      try {
        await onSaveFile?.("Belgeler/Birlesik.pdf", mergedFile);
        setMessage("PDF Belgeler klasörüne kaydedildi.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "PDF buluta kaydedilemedi.");
      }
    }}><Save size={14} /> Belgeler klasörüne kaydet</button>}
  </div>;
}
