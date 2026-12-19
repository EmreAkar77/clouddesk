"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Copy, Download, QrCode } from "lucide-react";
import { createQrDataUrl } from "./create-qr";

export default function QrGenerator() {
  const [text, setText] = useState("https://example.com");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      createQrDataUrl(text)
        .then((url) => { if (active) { setImage(url); setError(""); } })
        .catch((reason: unknown) => { if (active) { setImage(""); setError(reason instanceof Error ? reason.message : "QR kod üretilemedi."); } });
    }, 140);
    return () => { active = false; clearTimeout(timer); };
  }, [text]);
  const download = () => {
    if (!image) return;
    const anchor = document.createElement("a"); anchor.href = image; anchor.download = "cloud-desk-qr.png"; anchor.click();
  };
  const copy = async () => {
    if (!image) return;
    try {
      if (navigator.clipboard.write && typeof ClipboardItem !== "undefined") {
        const response = await fetch(image);
        await navigator.clipboard.write([new ClipboardItem({ "image/png": await response.blob() })]);
        setNotice("QR görseli panoya kopyalandı.");
      } else {
        await navigator.clipboard.writeText(text);
        setNotice("QR içeriği metin olarak kopyalandı.");
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Panoya kopyalanamadı.");
    }
  };
  return <div className="tool-app">
    <header className="tool-heading"><span className="tool-mark qr-mark"><QrCode size={17} /></span><div><h2>QR Stüdyosu</h2><p>Metin veya bağlantınız için kod oluşturun</p></div></header>
    <label className="field-label" htmlFor="qr-text">İÇERİK</label>
    <textarea id="qr-text" className="text-input" value={text} onChange={(event) => setText(event.target.value)} placeholder="Metin veya URL yazın" />
    {error && <p className="inline-error">{error}</p>}
    <div className="qr-preview">{image ? <Image src={image} alt="Oluşturulan QR kod" width={180} height={180} unoptimized /> : <span>Bir metin girin</span>}</div>
    <div className="button-row"><button className="primary-button" disabled={!image} onClick={download}><Download size={15} /> PNG indir</button><button className="secondary-button" disabled={!image} onClick={copy}><Copy size={15} /> Kopyala</button></div>
    {notice && <p className="status-message">{notice}</p>}
  </div>;
}
