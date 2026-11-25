# Kampüs Etkinlikleri API (backend)

Node.js + Express ile yazılmış REST API. Veriler MongoDB Atlas'ta tutulur (Mongoose).

## Çalıştırma

```bash
cd backend
npm install
cp .env.example .env   # MONGODB_URI'yi doldur
npm run seed    # 6 örnek etkinlik (2'si geçmiş tarihli)
npm run dev     # geliştirme (dosya değişince yeniden başlar)
npm start       # normal çalıştırma
```

API adresi: `http://localhost:3000`

## Ortam değişkenleri

| Değişken | Açıklama | Varsayılan |
| --- | --- | --- |
| `PORT` | Sunucunun dinlediği port | `3000` |
| `MONGODB_URI` | MongoDB bağlantı adresi (gerçek adres sadece `.env`'de) | — |

## REST sözleşmesi

| Method | Endpoint | Amaç | Başarılı | Hata | Durum |
| --- | --- | --- | --- | --- | --- |
| GET | `/health` | Sunucu ayakta mı? | 200 | — | çalışıyor |
| GET | `/events` | Liste, tarihe göre sıralı (`?search=git` başlıkta arar, `?category=Atölye` filtreler; ikisi birlikte de olur) | 200 | — | çalışıyor |
| GET | `/events/upcoming` | Bugün ve sonrası, en yakın önce | 200 | — | çalışıyor |
| GET | `/events/:id` | Tek etkinlik | 200 | 404 | çalışıyor |
| POST | `/events` | Yeni etkinlik | 201 | 400 | çalışıyor |
| PATCH | `/events/:id` | Sadece gönderilen alanları güncelle, güncel kaydı döndür | 200 | 400, 404 | çalışıyor |
| DELETE | `/events/:id` | Sil (yanıt gövdesi yok) | 204 | 404 | çalışıyor |

Status kodları: **200** tamam · **201** oluşturuldu · **204** içerik yok · **400** eksik/yanlış veri · **404** bulunamadı

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

POST için zorunlu alanlar: `title`, `category`, `date`.

- Tarih her yerde **GG-AA-YYYY** biçimindedir: `"15-10-2026"`. `"2026-10-15"` ya da `"31-02-2026"` → 400. Veritabanında gerçek `Date` olarak saklanır, böylece sıralama ve `/upcoming` doğru çalışır.
- Geçersiz ya da olmayan id her yerde 404 döner.
- PATCH'te boş body ve `_id`, `createdAt`, `updatedAt`, `__v` alanları → 400.

## Postman

İstek koleksiyonu: `requests/kampus-api.json` (Postman'de **Import** ile açılabilir).

Collection Runner sonucu: `requests/run-results.json` (18 istek, 45 test, 0 hata). Terminalden:

```bash
newman run https://webdersi.vercel.app/test.json
```
