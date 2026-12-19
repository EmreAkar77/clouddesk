"use client";

import { useState } from "react";
import { Check, Copy, Minimize2, Sparkles } from "lucide-react";
import { formatJson } from "./format";

export default function JsonFormatter() {
  const [input, setInput] = useState('{\n  "welcome": "Cloud Desk",\n  "ready": true\n}');
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const format = (compact: boolean) => {
    try {
      setOutput(formatJson(input, compact));
      setError("");
    } catch (issue) {
      setOutput("");
      setError(issue instanceof Error ? issue.message : "JSON biçimi geçersiz.");
    }
  };
  const copy = async () => {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); setNotice("Sonuç panoya kopyalandı."); }
    catch (issue) { setError(issue instanceof Error ? issue.message : "Panoya kopyalanamadı."); }
  };
  return <div className="tool-app">
    <header className="tool-heading"><span className="tool-mark json-mark"><Sparkles size={17} /></span><div><h2>JSON Atölyesi</h2><p>Verinizi doğrulayın ve düzenleyin</p></div></header>
    <label className="field-label" htmlFor="json-input">GİRİŞ</label>
    <textarea id="json-input" className="code-area" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
    <div className="button-row"><button className="primary-button" onClick={() => format(false)}><Check size={15} /> Biçimlendir</button><button className="secondary-button" onClick={() => format(true)}><Minimize2 size={15} /> Sıkıştır</button></div>
    {error && <div className="inline-error">{error}</div>}
    {notice && <p className="status-message">{notice}</p>}
    {output && <div className="output-wrap"><div className="output-title">SONUÇ <button onClick={copy} aria-label="Sonucu kopyala"><Copy size={14} /></button></div><pre>{output}</pre></div>}
  </div>;
}
