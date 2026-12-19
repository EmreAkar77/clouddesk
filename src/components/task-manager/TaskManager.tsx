"use client";

import { Activity, Cpu, Globe2, X } from "lucide-react";
import type { DesktopWindow } from "@/types";
import { getApp } from "@/config/apps";

export default function TaskManager({ windows, uptime, online, close }: {
  windows: DesktopWindow[];
  uptime: number;
  online: boolean;
  close: (id: string) => void;
}) {
  const duration = `${Math.floor(uptime / 60)} dk ${uptime % 60} sn`;
  return <div className="manager-app">
    <header className="tool-heading"><span className="tool-mark manager-mark"><Activity size={17} /></span><div><h2>Görev Merkezi</h2><p>Oturumunuzun canlı durumu</p></div></header>
    <div className="system-metrics">
      <div><Activity size={16} /><span>Çalışma süresi</span><strong>{duration}</strong></div>
      <div><Globe2 size={16} /><span>Bağlantı</span><strong className={online ? "online-text" : "offline-text"}>{online ? "Çevrimiçi" : "Çevrimdışı"}</strong></div>
      <div><Cpu size={16} /><span>Kaynak kullanımı</span><strong>Tahmini: {Math.min(8 + windows.length * 4, 88)}%</strong></div>
    </div>
    <p className="manager-caption"><Cpu size={13} /> Bellek ve kaynak değeri tarayıcı tarafından doğrudan ölçülmez; pencere sayısına dayalı yaklaşık göstergedir.</p>
    <div className="manager-title"><strong>Açık pencereler</strong><span>{windows.length}</span></div>
    <div className="manager-list">
      {windows.length ? windows.map((item) => {
        const app = getApp(item.app);
        const Icon = app?.icon || Activity;
        return <div key={item.id} className="manager-row"><span className={`app-icon-mini ${app?.color || "blue"}`}><Icon size={15} /></span><span>{item.title}</span><small>{item.minimized ? "Küçültüldü" : "Çalışıyor"}</small><button aria-label={`${item.title} penceresini kapat`} onClick={() => close(item.id)}><X size={14} /></button></div>;
      }) : <div className="manager-empty">Açık uygulama penceresi yok.</div>}
    </div>
  </div>;
}
