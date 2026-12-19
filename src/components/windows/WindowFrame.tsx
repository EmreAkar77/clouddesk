"use client";

import { Activity, FolderOpen, Minus, Settings, Square, X } from "lucide-react";
import { useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import type { DesktopWindow } from "@/types";
import { getApp } from "@/config/apps";

interface Props {
  window: DesktopWindow;
  children: ReactNode;
  focus: () => void;
  close: () => void;
  minimize: () => void;
  maximize: () => void;
  update: (geometry: { x: number; y: number; width: number; height: number }) => void;
}

export default function WindowFrame({ window: item, children, focus, close, minimize, maximize, update }: Props) {
  const definition = getApp(item.app);
  const CoreIcon = item.app === "explorer" ? FolderOpen : item.app === "settings" ? Settings : Activity;
  const Icon = definition?.icon || CoreIcon;
  const [drag, setDrag] = useState<{ pointerId: number; pointerX: number; pointerY: number; x: number; y: number } | null>(null);
  const [resize, setResize] = useState<{ pointerId: number; pointerX: number; pointerY: number; x: number; y: number; width: number; height: number; edge: string } | null>(null);
  const dragStart = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    event.preventDefault(); focus();
    setDrag({ pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, x: item.x, y: item.y });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const resizeStart = (edge: string, event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault(); event.stopPropagation(); focus();
    if (item.maximized) return;
    setResize({ pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, x: item.x, y: item.y, width: item.width, height: item.height, edge });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const dragMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag;
    if (!active || active.pointerId !== event.pointerId) return;
    const maxX = Math.max(0, window.innerWidth - item.width);
    const maxY = Math.max(0, window.innerHeight - item.height - 58);
    update({
      x: Math.max(0, Math.min(maxX, active.x + event.clientX - active.pointerX)),
      y: Math.max(0, Math.min(maxY, active.y + event.clientY - active.pointerY)),
      width: item.width,
      height: item.height,
    });
  };
  const resizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = resize;
    if (!active || active.pointerId !== event.pointerId) return;
    let { x, y, width, height } = active;
    const dx = event.clientX - active.pointerX; const dy = event.clientY - active.pointerY;
    if (active.edge.includes("e")) width += dx;
    if (active.edge.includes("s")) height += dy;
    if (active.edge.includes("w")) { width -= dx; x += dx; }
    if (active.edge.includes("n")) { height -= dy; y += dy; }
    if (x < 0) { width += x; x = 0; }
    if (y < 0) { height += y; y = 0; }
    width = Math.max(320, Math.min(width, window.innerWidth - x));
    height = Math.max(260, Math.min(height, window.innerHeight - y - 64));
    update({ x: Math.max(0, x), y: Math.max(0, y), width, height });
  };
  const endPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (drag?.pointerId === event.pointerId) setDrag(null);
    if (resize?.pointerId === event.pointerId) setResize(null);
  };

  return <section
    className={`window-frame ${item.maximized ? "window-maximized" : ""}`}
    style={item.maximized
      ? { zIndex: item.zIndex, display: item.minimized ? "none" : undefined }
      : { left: item.x, top: item.y, width: item.width, height: item.height, zIndex: item.zIndex, display: item.minimized ? "none" : undefined }}
    onPointerDown={focus}
  >
    <div className="window-titlebar" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={endPointer} onPointerCancel={endPointer} onDoubleClick={maximize}>
      <div className="window-title"><span className="window-app-symbol"><Icon size={12} /></span><strong>{item.title}</strong></div>
      <div className="window-controls"><button aria-label="Küçült" onClick={minimize}><Minus size={14} /></button><button aria-label={item.maximized ? "Geri yükle" : "Büyüt"} onClick={maximize}><Square size={12} /></button><button className="close-control" aria-label="Kapat" onClick={close}><X size={15} /></button></div>
    </div>
    <div className="window-content">{children}</div>
    {!item.maximized && ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((edge) => <div key={edge} className={`resize-handle resize-${edge}`} onPointerDown={(event) => resizeStart(edge, event)} onPointerMove={(event) => resizeMove(event)} onPointerUp={(event) => endPointer(event)} onPointerCancel={(event) => endPointer(event)} />)}
  </section>;
}
