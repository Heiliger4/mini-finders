# File storage — Cloudflare R2

Replace Supabase Storage buckets. Store **public URLs** in DB columns (`image_url`, `avatar_url`, `cover_image_url`, inline HTML `src`).

## Bucket layout (one R2 bucket, two prefixes)

| Prefix | Old bucket | Public | Purpose |
|---|---|---|---|
| `scholarship-images/` | `scholarship-images` | yes | covers, scholarship photos, editor images, AI cards |
| `avatars/` | `avatars` | yes | profile photos |

Env:

```
R2_BUCKET=scholarus
R2_PREFIX_IMAGES=scholarship-images
R2_PREFIX_AVATARS=avatars
R2_PUBLIC_BASE_URL=https://files.yourdomain.com
```

Object URL: `${R2_PUBLIC_BASE_URL}/${key}`

## Path conventions (keep these)

| Key | Who | When |
|---|---|---|
| `scholarship-images/{scholarshipId}.png` | Image gen service | AI cover, upsert |
| `scholarship-images/cover-{timestamp}.{ext}` | manager | blog cover |
| `scholarship-images/sch-{timestamp}.{ext}` | manager | scholarship photo |
| `scholarship-images/content-{timestamp}.{ext}` | manager | RichTextEditor insertImage |
| `avatars/{userId}/avatar.{ext}` | owner | profile; folder **must** be own user id |

## Nest implementation

- AWS SDK v3 `S3Client` with:
  - `region: "auto"`
  - `endpoint: https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
  - `credentials` from env
  - `forcePathStyle: true` if needed
- `PutObject` with `ContentType`, public-read via bucket public access or custom domain
- Max size `MAX_UPLOAD_BYTES` (5MB to match chat + typical images)
- Allowed MIME: `image/png`, `image/jpeg`, `image/webp`, `image/gif`

Endpoints: see [05-API.md](./05-API.md) uploads.

## Client flow

1. Next form `FormData` → `POST /api/uploads/image` or `/api/me/avatar`
2. Nest uploads to R2, returns `{ url }`
3. Client puts URL in form / editor / profile PATCH

Do not upload from the browser straight to R2 unless you add **presigned PUT** later. Start with Nest proxy (simpler CORS/auth).

## Rich text editor

Port `RichTextEditor.tsx`: contentEditable toolbar + image button uploads then `insertImage(url)`. Sanitize HTML with DOMPurify on **read** (guide detail already does).

## Cleanup

`cleanup-expired` does **not** delete R2 objects today. Optional improvement: delete `{id}.png` when scholarship is deleted. Not required for v1 parity.
