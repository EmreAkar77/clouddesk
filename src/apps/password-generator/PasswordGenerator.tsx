"use client";

import { useState } from "react";
import { Check, Copy, Dices, RefreshCw } from "lucide-react";
import { generatePassword, type CharacterSet } from "./password";

export default function PasswordGenerator() {
  const [length, setLength] = useState(18);
  const [selected, setSelected] = useState<CharacterSet[]>(["upper", "lower", "number", "symbol"]);
  const [password, setPassword] = useState(() => generatePassword(18, ["upper", "lower", "number", "symbol"]));
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const labels: [CharacterSet, string][] = [["upper", "Büyük harf"], ["lower", "Küçük harf"], ["number", "Rakam"], ["symbol", "Sembol"]];
  const toggle = (key: CharacterSet) => setSelected((value) => value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  return <div className="tool-app">
    <header className="tool-heading"><span className="tool-mark password-mark"><Dices size={17} /></span><div><h2>Parola Üretici</h2><p>Güvenli rastgele parolalar</p></div></header>
    <div className="password-output"><span>{password}</span><button aria-label="Parolayı kopyala" onClick={async () => {
      try { await navigator.clipboard.writeText(password); setCopied(true); setNotice("Parola panoya kopyalandı."); setTimeout(() => setCopied(false), 1300); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Panoya kopyalanamadı."); }
    }}>{copied ? <Check size={18} /> : <Copy size={18} />}</button></div>
    {notice && <p className="status-message">{notice}</p>}
    <div className="range-head"><label htmlFor="password-length">Parola uzunluğu</label><strong>{length}</strong></div>
    <input id="password-length" type="range" min="8" max="48" value={length} onChange={(event) => setLength(Number(event.target.value))} />
    <div className="check-grid">{labels.map(([key, label]) => <label key={key}><input type="checkbox" checked={selected.includes(key)} onChange={() => toggle(key)} />{label}</label>)}</div>
    <button className="primary-button full-button" onClick={() => { try { setPassword(generatePassword(length, selected)); } catch (error) { window.alert(error instanceof Error ? error.message : "Parola üretilemedi."); } }}><RefreshCw size={15} /> Yeni parola üret</button>
    <p className="privacy-note">Parola yalnızca bu tarayıcıda, Web Crypto ile üretilir.</p>
  </div>;
}
