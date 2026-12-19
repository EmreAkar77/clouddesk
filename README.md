# CLOUD DESK

Tarayıcı üzerinde çalışan, Türkçe arayüzlü bir web masaüstü deneyimi. Next.js 16 App Router, React, TypeScript ve Tailwind CSS ile geliştirilmiştir.

## Gereksinimler

- Node.js 20.9 veya üzeri
- npm

## Yerel kurulum

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Uygulamayı `http://localhost:3000` adresinde açın. Varsayılan depolama, proje dizinindeki `.data/cloud-desk` klasörüne yazar; bu klasör Git dışında tutulur. İstenirse `CLOUD_DESK_DATA_DIR` ile özel bir mutlak yol verilebilir.

## Depolama mimarisi

Sunucu tarafındaki `StorageProvider` arayüzü, aynı dosya API'sini yerel Node dosya sistemi veya Vercel Blob üzerinde çalıştırır. `STORAGE_PROVIDER=local` yerel depolamayı; `STORAGE_PROVIDER=vercel-blob` Blob adaptörünü seçer. Blob seçiliyse gerekli gizli değişkenlerin yokluğu yapılandırma hatası verir; yerel geliştirmede otomatik Blob bağlantısı denenmez.

Her masaüstü kodu kendi alanına ayrılır. Blob nesne yolları masaüstü kodunun sunucu tarafındaki HMAC özetiyle adlandırılır; ham kod nesne adlarında görünmez. Dosya başına 3 MiB ve masaüstü başına 20 MiB sınırı sunucu tarafında uygulanır. İstemci kontrolleri erken geri bildirim içindir; güvenlik sınırı API'dedir.

## Masaüstü kodu ve güvenlik sınırları

Masaüstü kodu 3–20 ASCII harf/rakamdan oluşur ve bağlantı sonrası `HttpOnly`, `SameSite=Strict` çerezinde tutulur. Bu sistem bir üyelik veya güçlü kimlik doğrulama sistemi değildir: kodu bilen herkes o masaüstüne erişebilir. Kodları tahmin edilmesi güç seçin. Vercel Blob nesneleri private erişimle saklanır ve sunucu tarafında Blob SDK ile okunur. HTTPS dağıtımında oturum çerezi `Secure` olur. Vercel Blob token'ı yalnızca sunucu ortamında okunur.

Varsayılan olarak yalnızca `CLOUD2026` masaüstü kodu kabul edilir. Başka bir koda izin vermek için Vercel environment variables bölümünde `CLOUD_DESK_ALLOWED_CODE` değerini güncelleyin.

## Vercel Blob kurulumu

Vercel projesinde private erişimi destekleyen Blob store oluşturun ve `BLOB_READ_WRITE_TOKEN` ile en az 32 karakter uzunluğunda kararlı, rastgele `CLOUD_DESK_NAMESPACE_SECRET` değerlerini Vercel Project Settings → Environment Variables bölümüne ekleyin. `STORAGE_PROVIDER=vercel-blob` olarak ayarlayın. Namespace secret değerini değiştirmek mevcut masaüstü Blob yollarını erişilemez yapar. Gizli değerleri `.env.local` dışında veya istemci kodunda bulundurmayın.

Vercel değişkenleri ekledikten sonra yalnızca kaydetmek yeterli değildir: aynı production/preview ortamlarında değişikliklerin görünmesi için **Deployments → ... → Redeploy** işlemini uygulayın. `BLOB_READ_WRITE_TOKEN` bir yerel `.env.local` dosyasıyla Vercel’e otomatik aktarılmaz.

## Vercel yayını

1. Projeyi kendi GitHub deponuza ekleyip Vercel'de **Add New → Project** ile içe aktarın (bu proje hesabınıza bağlanmaz veya sizin yerinize deploy yapmaz).
2. Vercel Project Settings → Storage bölümünden private erişimli Blob store oluşturun.
3. Project Settings → Environment Variables altında `STORAGE_PROVIDER=vercel-blob`, Blob store'dan alınan `BLOB_READ_WRITE_TOKEN` ve en az 32 karakterli sabit `CLOUD_DESK_NAMESPACE_SECRET` değerlerini ekleyin.
4. Vercel'in Next.js varsayılan build ayarlarını kullanarak deploy edin. `npm run build` yerelde doğrulanmıştır.
5. `.env.local` dosyasını, Blob token'ını veya namespace secret'ını Git'e eklemeyin; `.data` yerel depolaması için kullanılır ve `.gitignore` içindedir.

## API

- `POST /api/desktop/connect`, `GET /api/desktop/session`, `POST /api/desktop/logout`
- `GET|POST|DELETE /api/files`; `GET /api/files/download?path=...`
- `GET|POST|PATCH|DELETE /api/folders`
- `GET|PUT /api/settings`

Tüm istek gövdeleri Zod ile doğrulanır ve masaüstü çerezi sunucu tarafında denetlenir. Dosya yolları masaüstü alanına göre sınırlandırılır.

## Kontroller

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```

## Yapı

- `src/app`: App Router sayfaları ve Route Handlers
- `src/components`: Masaüstü, pencere, görev çubuğu ve dosya arayüzü
- `src/apps`: Altı kullanıcı uygulaması
- `src/lib/storage`: Yerel ve Vercel Blob adaptörleri
- `src/lib/filesystem`: Güvenli yol ve kota kuralları
- `src/lib/desktop`: Masaüstü oturumu/çerez işlemleri
