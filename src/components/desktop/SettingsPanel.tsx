"use client";

import { Check, Moon, Sun } from "lucide-react";
import type { DesktopSettings } from "@/types";

export default function SettingsPanel({ settings, onChange }: { settings: DesktopSettings; onChange: (value: DesktopSettings) => void }) {
  return <div className="settings-app">
    <header className="tool-heading"><span className="tool-mark settings-mark"><Sun size={17} /></span><div><h2>Kişiselleştirme</h2><p>Çalışma alanınızı düzenleyin</p></div></header>
    <h3>Görünüm teması</h3>
    <div className="theme-options">
      <button className={settings.theme === "dark" ? "theme-card active" : "theme-card"} onClick={() => onChange({ ...settings, theme: "dark" })}><span className="theme-preview dark-preview"><Moon size={18} /></span><span>Koyu tema</span>{settings.theme === "dark" && <Check size={14} />}</button>
      <button className={settings.theme === "light" ? "theme-card active" : "theme-card"} onClick={() => onChange({ ...settings, theme: "light" })}><span className="theme-preview light-preview"><Sun size={18} /></span><span>Açık tema</span>{settings.theme === "light" && <Check size={14} />}</button>
    </div>
    <h3>Duvar kâğıdı</h3>
    <div className="wallpaper-options">
      <button className={`wallpaper-card aurora-wallpaper ${settings.wallpaper === "aurora" ? "active" : ""}`} onClick={() => onChange({ ...settings, wallpaper: "aurora" })}><span>Derinlik</span></button>
      <button className={`wallpaper-card coast-wallpaper ${settings.wallpaper === "coast" ? "active" : ""}`} onClick={() => onChange({ ...settings, wallpaper: "coast" })}><span>Ufuk</span></button>
    </div>
    <p className="privacy-note">Tema ve duvar kâğıdı masaüstü bulut alanınıza kaydedilir.</p>
  </div>;
}
