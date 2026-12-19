"use client";

import { useState } from "react";
import { FilePlus2, FolderOpen, Save } from "lucide-react";
import type { AppProps } from "@/types";

export default function Notepad({ onSaveText, onOpenText, openDocument }: AppProps) {
  const [name, setName] = useState(openDocument?.name || "Yeni belge.txt");
  const [text, setText] = useState(openDocument?.text || "");
  const [savedText, setSavedText] = useState(openDocument?.text || "");
  const [notice, setNotice] = useState("");
  const dirty = text !== savedText;
  const save = async () => {
    if (!onSaveText) { setNotice("Bulut depolama bağlantısı hazır değil."); return; }
    try {
      await onSaveText(name, text);
      setSavedText(text); setNotice("Buluta kaydedildi.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Dosya kaydedilemedi.");
    }
  };
  const open = async () => {
    const result = await onOpenText?.();
    if (!result) return;
    setName(result.name); setText(result.text); setSavedText(result.text); setNotice("Dosya açıldı.");
  };
  return <div className="notepad-app">
    <div className="notepad-toolbar"><button onClick={() => { setName("Yeni belge.txt"); setText(""); setSavedText(""); setNotice(""); }}><FilePlus2 size={15} /> Yeni</button><button onClick={open}><FolderOpen size={15} /> Aç</button><button className="save-action" onClick={save}><Save size={15} /> Kaydet</button><span className="dirty-indicator">{dirty ? "Kaydedilmemiş değişiklikler" : notice || "Tüm değişiklikler kaydedildi"}</span></div>
    <input aria-label="Dosya adı" className="notepad-name" value={name} onChange={(event) => setName(event.target.value)} />
    <textarea aria-label="Belge metni" className="notepad-editor" value={text} onChange={(event) => setText(event.target.value)} placeholder="Yazmaya başlayın…" spellCheck />
    <footer><span>{text.length} karakter</span><span>UTF-8 · Düz metin</span></footer>
  </div>;
}
