"use client";

import { useState } from "react";
import { calculate } from "./math";

const keys = ["AC", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];

export default function Calculator() {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState("");
  const [fresh, setFresh] = useState(false);

  const press = (key: string) => {
    if (key === "AC") { setDisplay("0"); setStored(null); setOperator(""); setFresh(false); return; }
    if (key === "⌫") { setDisplay((value) => value.length > 1 ? value.slice(0, -1) : "0"); return; }
    if (key === "±") { setDisplay((value) => value.startsWith("-") ? value.slice(1) : `-${value}`); return; }
    if (key === "%") { setDisplay((value) => String(Number(value) / 100)); return; }
    if (["+", "−", "×", "÷"].includes(key)) {
      const current = Number(display);
      setStored(operator && stored !== null && !fresh ? calculate(stored, operator, current) : current);
      setOperator(key); setFresh(true); return;
    }
    if (key === "=") {
      if (stored !== null && operator) {
        const result = calculate(stored, operator, Number(display));
        setDisplay(Number.isFinite(result) ? String(Number(result.toPrecision(10))) : "Hata");
        setStored(null); setOperator(""); setFresh(true);
      }
      return;
    }
    if (key === "." && !fresh && display.includes(".")) return;
    setDisplay((value) => fresh || value === "0" || value === "Hata" ? (key === "." ? "0." : key) : value + key);
    setFresh(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const mapped: Record<string, string> = { "*": "×", "/": "÷", "-": "−", Enter: "=", Backspace: "⌫", Escape: "AC" };
    const key = mapped[event.key] || event.key;
    if (keys.includes(key)) { event.preventDefault(); press(key); }
  };

  return <div className="calc-app" tabIndex={0} onPointerDown={(event) => event.currentTarget.focus()} onKeyDown={handleKeyDown}>
    <div className="calc-display"><span>{operator && stored !== null ? `${stored} ${operator}` : "CLOUD CALC"}</span><strong>{display}</strong></div>
    <div className="calc-grid">{keys.map((key) => <button key={key} className={`${["÷", "×", "−", "+", "="].includes(key) ? "calc-op" : ""} ${key === "0" ? "calc-zero" : ""}`} onClick={() => press(key)}>{key}</button>)}</div>
  </div>;
}
