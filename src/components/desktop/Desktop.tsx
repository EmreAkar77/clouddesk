"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Activity, ArrowRight, ChevronDown, Cloud, FileText, Folder, FolderOpen, Grid2X2, LogOut, Maximize, Moon, Power, Search, Settings, Sun, Wifi } from "lucide-react";
import { apps, coreApps, getApp } from "@/config/apps";
import { windowReducer } from "@/lib/window-manager/reducer";
import type { DesktopSettings, DesktopWindow } from "@/types";
import WindowFrame from "@/components/windows/WindowFrame";
import FileExplorer from "@/components/file-explorer/FileExplorer";
import TaskManager from "@/components/task-manager/TaskManager";
import SettingsPanel from "./SettingsPanel";

const initialSettings: DesktopSettings = { theme: "dark", wallpaper: "aurora" };
export default function Desktop() {
  const [boot, setBoot] = useState(true);
  const [connected, setConnected] = useState(false);
  const [code, setCode] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [connectError, setConnectError] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [settings, setSettings] = useState(initialSettings);
  const [windows, dispatch] = useReducer(windowReducer, []);
  const [startOpen, setStartOpen] = useState(false);
  const [context, setContext] = useState<{ x: number; y: number } | null>(null);
  const [clock, setClock] = useState(new Date());
  const [fullscreen, setFullscreen] = useState(false);
  const [online, setOnline] = useState(true);
  const [uptime, setUptime] = useState(0);
  const [desktopEntries, setDesktopEntries] = useState<{ name: string; path: string; kind: string }[]>([]);
  const [explorerPaths, setExplorerPaths] = useState<Record<string, string>>({});
  const [documents, setDocuments] = useState<Record<string, { name: string; text: string }>>({});
  const [toast, setToast] = useState("");
  const startMenuRef = useRef<HTMLDivElement>(null);
  const startButtonRef = useRef<HTMLDivElement>(null);
  const aliveAt = useRef(0);

  const loadSettings = useCallback(async () => {
    if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Ayarlar yüklenemedi.");
    const response = await fetch("/api/settings", { cache: "no-store" });
    const result = await response.json() as DesktopSettings & { error?: string };
    if (!response.ok) throw new Error(result.error || "Ayarlar alınamadı.");
    setSettings(result);
  }, []);

  const loadDesktopFiles = useCallback(async () => {
    if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Masaüstü dosyaları yüklenemedi.");
    const response = await fetch("/api/files?path=Masa%C3%BCst%C3%BC", { cache: "no-store" });
    const result = await response.json() as { entries?: { name: string; path: string; kind: string }[]; error?: string };
    if (!response.ok) throw new Error(result.error || "Masaüstü dosyaları yüklenemedi.");
    setDesktopEntries(result.entries || []);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setBoot(false), 1700);
    void (async () => {
      try {
        const response = await fetch("/api/desktop/session", { cache: "no-store" });
        if (!response.ok) throw new Error("Oturum durumu kontrol edilemedi.");
        const session = await response.json() as { connected: boolean };
        if (session.connected) {
          await loadSettings();
          await loadDesktopFiles();
          setConnected(true);
        }
      } catch (issue) {
        setConnectError(issue instanceof Error ? issue.message : "Oturum durumu kontrol edilemedi.");
      }
    })();
    return () => window.clearTimeout(timer);
  }, [loadDesktopFiles, loadSettings]);

  useEffect(() => {
    aliveAt.current = Date.now();
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    const fullChange = () => setFullscreen(Boolean(document.fullscreenElement));
    const onlineChange = () => setOnline(navigator.onLine);
    const interval = window.setInterval(() => setUptime(Math.floor((Date.now() - aliveAt.current) / 1000)), 1000);
    document.addEventListener("fullscreenchange", fullChange);
    window.addEventListener("online", onlineChange);
    window.addEventListener("offline", onlineChange);
    return () => {
      window.clearInterval(timer); window.clearInterval(interval);
      document.removeEventListener("fullscreenchange", fullChange);
      window.removeEventListener("online", onlineChange); window.removeEventListener("offline", onlineChange);
    };
  }, []);

  useEffect(() => {
    if (!startOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!startMenuRef.current?.contains(event.target as Node) && !startButtonRef.current?.contains(event.target as Node)) setStartOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [startOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  const showToast = (message: string) => {
    setToast(message); window.setTimeout(() => setToast(""), 2600);
  };

  const changeSettings = async (value: DesktopSettings) => {
    const previous = settings;
    setSettings(value);
    try {
      if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Ayarlar kaydedilemedi.");
      const response = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Ayarlar kaydedilemedi.");
      showToast("Görünüm ayarları buluta kaydedildi.");
    } catch (issue) {
      setSettings(previous);
      showToast(issue instanceof Error ? issue.message : "Ayarlar kaydedilemedi.");
    }
  };

  const openApp = (id: string, initialPath = "") => {
    const definition = getApp(id);
    const core = coreApps.find((app) => app.id === id);
    if (!definition && !core) return;
    const size = definition?.size || core!.size;
    const title = definition?.title || core!.title;
    const width = Math.min(size.width, window.innerWidth - 40);
    const height = Math.min(size.height, window.innerHeight - 100);
    const created: DesktopWindow = {
      id: crypto.randomUUID(), app: id, title,
      width, height,
      x: Math.max(12, Math.round((window.innerWidth - width) / 2 + (windows.length % 5) * 22)),
      y: Math.max(12, Math.round((window.innerHeight - height - 56) / 2 + (windows.length % 5) * 18)),
      zIndex: 1, minimized: false, maximized: false,
    };
    dispatch({ type: "open", window: created });
    if (id === "explorer") setExplorerPaths((current) => ({ ...current, [created.id]: initialPath }));
    setStartOpen(false);
    setContext(null);
  };

  const openFileExplorer = (path = "") => openApp("explorer", path);
  const openDesktopEntry = async (entry: { name: string; path: string; kind: string }) => {
    if (entry.kind === "folder") { openFileExplorer(entry.path); return; }
    if (entry.name.toLowerCase().endsWith(".txt")) {
      try {
        const response = await fetch(`/api/files/download?path=${encodeURIComponent(entry.path)}`);
        if (!response.ok) throw new Error("Metin dosyası açılamadı.");
        const documentText = await response.text();
        const newWindow: DesktopWindow = { id: crypto.randomUUID(), app: "notepad", title: entry.name, x: 110, y: 80, width: 720, height: 520, zIndex: 1, minimized: false, maximized: false };
        setDocuments((current) => ({ ...current, [newWindow.id]: { name: entry.name, text: documentText } }));
        dispatch({ type: "open", window: newWindow });
      } catch (issue) { showToast(issue instanceof Error ? issue.message : "Dosya açılamadı."); }
      return;
    }
    const anchor = document.createElement("a");
    anchor.href = `/api/files/download?path=${encodeURIComponent(entry.path)}`;
    anchor.download = entry.name;
    anchor.click();
  };

  const connect = async (event: React.FormEvent) => {
    event.preventDefault(); setConnecting(true); setConnectError("");
    try {
      if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Masaüstüne bağlanılamadı.");
      const response = await fetch("/api/desktop/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: codeInput.trim() }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Masaüstüne bağlanılamadı.");
      await loadSettings(); await loadDesktopFiles();
      setCode(codeInput.trim().toUpperCase()); setConnected(true);
    } catch (issue) {
      setConnectError(issue instanceof Error ? issue.message : "Bağlantı kurulamadı.");
    } finally { setConnecting(false); }
  };

  const logout = async () => {
    try {
      if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Oturum kapatılamadı.");
      const response = await fetch("/api/desktop/logout", { method: "POST" });
      if (!response.ok) throw new Error("Masaüstü oturumu kapatılamadı.");
      setConnected(false); setCode(""); setCodeInput(""); dispatch({ type: "close-all" });
    } catch (issue) {
      showToast(issue instanceof Error ? issue.message : "Masaüstü oturumu kapatılamadı.");
    }
  };

  const saveText = async (name: string, text: string) => {
    if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Dosya kaydedilemedi.");
    const safeName = name.trim().replace(/[\\/]/g, "");
    if (!safeName || safeName.startsWith(".")) throw new Error("Geçerli bir dosya adı yazın.");
    const form = new FormData(); form.set("path", `Belgeler/${safeName.endsWith(".txt") ? safeName : `${safeName}.txt`}`); form.set("file", new File([text], safeName, { type: "text/plain" })); form.set("overwrite", "true");
    const response = await fetch("/api/files", { method: "POST", body: form });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error || "Dosya kaydedilemedi.");
    await loadDesktopFiles();
  };
  const saveFile = async (name: string, file: Blob) => {
    if (!navigator.onLine) throw new Error("İnternet bağlantısı yok. Dosya kaydedilemedi.");
    const form = new FormData();
    form.set("path", name);
    form.set("file", new File([file], name.split("/").pop() || "dosya", { type: file.type }));
    form.set("overwrite", "true");
    const response = await fetch("/api/files", { method: "POST", body: form });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error || "Dosya buluta kaydedilemedi.");
    await loadDesktopFiles();
  };
  const openText = async () => {
    const response = await fetch("/api/files?path=Belgeler", { cache: "no-store" });
    const body = await response.json() as { entries: { name: string; path: string; kind: string }[]; error?: string };
    if (!response.ok) throw new Error(body.error || "Belgeler listelenemedi.");
    const files = body.entries.filter((item) => item.kind === "file" && item.name.toLowerCase().endsWith(".txt"));
    if (!files.length) { showToast("Belgeler klasöründe TXT dosyası yok."); return null; }
    const selected = window.prompt(`Açılacak dosyanın numarasını girin:\n${files.map((file, index) => `${index + 1}. ${file.name}`).join("\n")}`, "1");
    const file = files[Number(selected) - 1];
    if (!file) return null;
    const content = await fetch(`/api/files/download?path=${encodeURIComponent(file.path)}`);
    if (!content.ok) throw new Error("Dosya indirilemedi.");
    return { name: file.name, text: await content.text() };
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { showToast("Tam ekran bu tarayıcıda kullanılamıyor."); }
  };

  const allMenuApps = useMemo(() => [
    ...coreApps.map(({ id, title, icon, color }) => ({ id, title, icon, color })),
    ...apps.map(({ id, title, icon, color }) => ({ id, title, icon, color })),
  ], []);

  if (boot) return <main className="boot-screen"><div className="boot-logo"><span>c</span></div><div className="boot-brand">CLOUD<span>DESK</span></div><p>Bulut çalışma alanınız hazırlanıyor</p><div className="boot-loader"><i /></div><small>PERSONAL CLOUD ENVIRONMENT</small></main>;

  if (!connected) return <main className="connect-screen"><div className="connect-orb orb-one" /><div className="connect-orb orb-two" /><div className="connect-top"><span className="brand-symbol">c</span><strong>CLOUD<span>DESK</span></strong><span className="secure-label"><Cloud size={13} /> PRIVATE CLOUD SPACE</span></div><section className="connect-card"><div className="connect-icon"><Cloud size={23} /></div><span className="eyebrow">KİŞİSEL BULUT ALANINIZ</span><h1>Çalışma alanınıza<br /><em>bağlanın.</em></h1><p>Dosyalarınız ve ayarlarınız size özel masaüstü koduyla her yerde yanınızda.</p><form onSubmit={connect}><label htmlFor="desktop-code">MASAÜSTÜ KODU</label><div className="code-input-wrap"><input id="desktop-code" autoComplete="off" autoCapitalize="characters" maxLength={20} minLength={3} pattern="[A-Za-z0-9]{3,20}" placeholder="Örn. CLOUD2026" value={codeInput} onChange={(event) => setCodeInput(event.target.value)} /><span>{codeInput.length}/20</span></div>{connectError && <div className="connect-error">{connectError}</div>}<button className="connect-button" type="submit" disabled={connecting || codeInput.trim().length < 3}>{connecting ? "Bağlanıyor…" : "Masaüstüne bağlan"}<ArrowRight size={17} /></button></form><div className="connect-divider"><span />İLK KEZ Mİ BURADASINIZ?<span /></div><p className="connect-hint">Yeni bir kod belirleyin; sonraki ziyaretinizde aynı kodla devam edin.</p></section><footer className="connect-footer"><span>END-TO-END SESSION ISOLATION</span><span>© CLOUD DESK 2026</span></footer></main>;

  return <main className={`desktop-shell wallpaper-${settings.wallpaper} theme-${settings.theme}`} onContextMenu={(event) => { if ((event.target as HTMLElement).closest(".window-frame,.taskbar,.start-menu")) return; event.preventDefault(); setContext({ x: Math.min(event.clientX, window.innerWidth - 230), y: Math.min(event.clientY, window.innerHeight - 190) }); }} onClick={() => context && setContext(null)}>
    <div className="wallpaper-glow" />
    <div className="desktop-topline"><div className="desktop-status-brand"><span className="brand-symbol small">c</span><strong>CLOUD DESK</strong><span className="status-dot" />PRIVATE WORKSPACE</div><div className="desktop-top-right"><span><Wifi size={13} /> {online ? "Bağlı" : "Çevrimdışı"}</span><button onClick={logout} title="Masaüstünden çıkış"><LogOut size={15} /></button></div></div>
    <div className="desktop-icons">
      {apps.map((app) => { const Icon = app.icon; return <button className="desktop-icon" key={app.id} onDoubleClick={() => openApp(app.id)} onClick={() => undefined}><span className={`icon-tile ${app.color}`}><Icon size={22} strokeWidth={1.7} /></span><span>{app.title}</span></button>; })}
      <button className="desktop-icon" onDoubleClick={() => openApp("explorer")}><span className="icon-tile amber"><FolderOpen size={22} /></span><span>Dosya Gezgini</span></button>
      <button className="desktop-icon" onDoubleClick={() => openApp("task-manager")}><span className="icon-tile cyan"><Activity size={22} /></span><span>Görev Merkezi</span></button>
      {desktopEntries.map((entry) => <button className="desktop-icon" key={entry.path} onDoubleClick={() => void openDesktopEntry(entry)}><span className={`icon-tile ${entry.kind === "folder" ? "folder-tile" : "mint"}`}>{entry.kind === "folder" ? <Folder size={22} /> : <FileText size={22} />}</span><span>{entry.name}</span></button>)}
    </div>
    <div className="desktop-clock"><strong>{clock.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</strong><span>{clock.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</span></div>
    {windows.map((item) => <WindowFrame key={item.id} window={item} focus={() => dispatch({ type: "focus", id: item.id })} close={() => dispatch({ type: "close", id: item.id })} minimize={() => dispatch({ type: "minimize", id: item.id })} maximize={() => dispatch({ type: "maximize", id: item.id })} update={(geometry) => dispatch({ type: "resize", id: item.id, ...geometry })}>
      {(() => {
        const definition = getApp(item.app);
        if (definition) {
          const Component = definition.component;
          if (item.app === "notepad") return <Component onSaveText={saveText} onOpenText={openText} openDocument={documents[item.id]} />;
          if (item.app === "pdf") return <Component onSaveFile={saveFile} />;
          return <Component />;
        }
        if (item.app === "explorer") return <FileExplorer initialPath={explorerPaths[item.id] || ""} onFileSystemChange={() => void loadDesktopFiles()} onOpenText={(name, text) => {
          const newWindow: DesktopWindow = { id: crypto.randomUUID(), app: "notepad", title: name, x: 110, y: 80, width: 720, height: 520, zIndex: 1, minimized: false, maximized: false };
          setDocuments((current) => ({ ...current, [newWindow.id]: { name, text } }));
          dispatch({ type: "open", window: newWindow });
        }} />;
        if (item.app === "task-manager") return <TaskManager windows={windows} uptime={uptime} online={online} close={(id) => dispatch({ type: "close", id })} />;
        if (item.app === "settings") return <SettingsPanel settings={settings} onChange={(value) => void changeSettings(value)} />;
        return null;
      })()}
    </WindowFrame>)}
    {context && <div className="desktop-context-menu" style={{ left: context.x, top: context.y }} onClick={(event) => event.stopPropagation()}>
      <button onClick={() => { setContext(null); void loadDesktopFiles(); }}><Grid2X2 size={15} /> Masaüstünü yenile</button>
      <button onClick={() => { setContext(null); openApp("settings"); }}><Settings size={15} /> Kişiselleştir</button>
      <button onClick={() => { setContext(null); void changeSettings({ ...settings, wallpaper: settings.wallpaper === "aurora" ? "coast" : "aurora" }); }}><Sun size={15} /> Duvar kâğıdını değiştir</button>
    </div>}
    {startOpen && <div ref={startMenuRef} className="start-menu"><div className="start-search"><Search size={16} /><span>Uygulama veya ayar ara</span><kbd>⌘ K</kbd></div><div className="start-section-head"><strong>Uygulamalar</strong><button onClick={() => setStartOpen(false)}>Tümü <ArrowRight size={13} /></button></div><div className="start-app-grid">{allMenuApps.map((app) => { const Icon = app.icon; return <button key={app.id} onClick={() => openApp(app.id)}><span className={`icon-tile mini ${app.color}`}><Icon size={19} /></span><span>{app.title}</span></button>; })}</div><div className="start-footer"><div><span className="avatar-mark">C</span><div><strong>{code || "Bulut masaüstü"}</strong><small>Özel çalışma alanı</small></div></div><button title="Çıkış yap" onClick={logout}><Power size={16} /></button></div></div>}
    <div className="taskbar" onClick={(event) => event.stopPropagation()}>
      <div className="taskbar-left"><div className="taskbar-brand"><span className="brand-symbol small">c</span><span>CLOUD DESK</span></div><div ref={startButtonRef} className="start-anchor"><button className={`start-button ${startOpen ? "active" : ""}`} onClick={() => setStartOpen((value) => !value)}><Grid2X2 size={17} /><span>Başlat</span></button></div></div>
      <div className="taskbar-apps">{windows.map((item) => { const definition = getApp(item.app); const core = coreApps.find((app) => app.id === item.app); const Icon = definition?.icon || core?.icon || Activity; return <button key={item.id} className={`taskbar-window ${!item.minimized ? "active" : ""}`} title={item.title} onClick={() => dispatch({ type: item.minimized ? "restore" : "focus", id: item.id })}><Icon size={16} /><span>{item.title}</span></button>; })}</div>
      <div className="taskbar-right"><button className="system-tray" title="Sistem durumu"><span className={`online-indicator ${online ? "" : "offline"}`} /><Wifi size={15} /></button><button className="tray-button" title={settings.theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"} onClick={() => void changeSettings({ ...settings, theme: settings.theme === "dark" ? "light" : "dark" })}>{settings.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}</button><button className="tray-button" title={fullscreen ? "Tam ekrandan çık" : "Tam ekran"} onClick={() => void toggleFullscreen()}><Maximize size={14} /></button><div className="taskbar-clock"><strong>{clock.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</strong><span>{clock.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" })}</span></div><button className="tray-settings" title="Kişiselleştirme" onClick={() => openApp("settings")}><Settings size={15} /><ChevronDown size={11} /></button></div>
    </div>
    {toast && <div className="desktop-toast">{toast}</div>}
  </main>;
}
