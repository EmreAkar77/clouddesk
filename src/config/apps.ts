"use client";

import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, Braces, Calculator as CalculatorIcon, FileText, Files, FolderOpen, KeyRound, QrCode, Settings } from "lucide-react";
import Calculator from "@/apps/calculator/Calculator";
import JsonFormatter from "@/apps/json-formatter/JsonFormatter";
import Notepad from "@/apps/notepad/Notepad";
import PasswordGenerator from "@/apps/password-generator/PasswordGenerator";
import PdfMerger from "@/apps/pdf-merger/PdfMerger";
import QrGenerator from "@/apps/qr-generator/QrGenerator";
import type { AppProps } from "@/types";

export interface AppDefinition {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  component: ComponentType<AppProps>;
  size: { width: number; height: number };
}

export const apps: AppDefinition[] = [
  { id: "notepad", title: "Not Defteri", subtitle: "Yazı ve notlar", icon: FileText, color: "mint", component: Notepad, size: { width: 720, height: 520 } },
  { id: "pdf", title: "PDF Birleştirici", subtitle: "PDF araçları", icon: Files, color: "coral", component: PdfMerger, size: { width: 680, height: 600 } },
  { id: "calculator", title: "Hesap Makinesi", subtitle: "Hızlı hesaplama", icon: CalculatorIcon, color: "blue", component: Calculator, size: { width: 360, height: 500 } },
  { id: "qr", title: "QR Kod Stüdyosu", subtitle: "QR kod üret", icon: QrCode, color: "purple", component: QrGenerator, size: { width: 440, height: 650 } },
  { id: "password", title: "Parola Üretici", subtitle: "Güvenli parola", icon: KeyRound, color: "amber", component: PasswordGenerator, size: { width: 460, height: 570 } },
  { id: "json", title: "JSON Atölyesi", subtitle: "Biçimlendirici", icon: Braces, color: "cyan", component: JsonFormatter, size: { width: 580, height: 650 } },
];

export interface CoreAppDefinition {
  id: "explorer" | "task-manager" | "settings";
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  size: { width: number; height: number };
}

export const coreApps: CoreAppDefinition[] = [
  { id: "explorer", title: "Dosya Gezgini", subtitle: "Dosyalar ve klasörler", icon: FolderOpen, color: "amber", size: { width: 850, height: 590 } },
  { id: "task-manager", title: "Görev Merkezi", subtitle: "Oturum durumu", icon: Activity, color: "cyan", size: { width: 570, height: 590 } },
  { id: "settings", title: "Kişiselleştirme", subtitle: "Tema ve duvar kâğıdı", icon: Settings, color: "blue", size: { width: 570, height: 590 } },
];

export function getApp(id: string) {
  return apps.find((app) => app.id === id);
}
