# Deployment guide: School ERP frontend

The frontend is a static single-page app (Vite build). It talks to the Django backend over HTTPS with JWT. Nothing has been deployed: **do not deploy to a live server without approval.**

## 1. What you need
- A Linux server (or any static host) with **Nginx 1.20+**, or Docker.
- **Node.js 20.19+ (22 LTS recommended)** and npm on the build machine.
- The backend running over HTTPS. Examples here use `https://api.example.com` for the backend and `https://erp.example.com` for the panel; use your own names.
- A TLS certificate for the panel's domain (e.g. Let's Encrypt).

## 2. Backend settings the frontend depends on
Set these in the backend `.env` (not in the frontend):

| Setting | Value |
|---|---|
| `CORS_ALLOW_ALL_ORIGINS` | `False` in production |
| `CORS_ALLOWED_ORIGINS` | `https://erp.example.com` (the panel's address) |
| `ALLOWED_HOSTS` / `CSRF_TRUSTED_ORIGINS` | include the API host |
| HTTPS | the backend must be served over HTTPS, otherwise browsers block calls from the HTTPS panel (mixed content) |
| Media / S3 | photos and documents are fetched with the token; if S3 is used, its origin must be in the panel's CSP `connect-src` / `img-src` (see `deploy/nginx.conf`) |
| Upload size | Nginx in front of the backend needs `client_max_body_size 20m;` (photos, documents) |

If the panel and the API share one domain (Nginx proxies `/api/` to Django), CORS is not needed. Then use `VITE_API_BASE_URL=/api/v1`.

## 3. Install and configure
```bash
git clone <your-frontend-repo> school-frontend && cd school-frontend
npm install                 # creates package-lock.json the first time: commit it
cp .env.example .env.production.local
```
Edit `.env.production.local`:
```env
VITE_API_BASE_URL=https://api.example.com/api/v1/
VITE_APP_NAME=School ERP
VITE_API_TIMEOUT_MS=30000
VITE_REMEMBER_STORAGE=local
```
These values are **baked into the build** and visible in the browser: never put secrets there. If `VITE_API_BASE_URL` is missing, a production build calls `/api/v1` on its own domain; it never falls back to localhost.

Keep the role table in step with the backend:
```bash
npm run sync-policy   # reads ../school_claude/accounts/access_policy.py
```

## 4. Check and build
```bash
npx tsc --noEmit -p tsconfig.app.json
npm run lint
npm test
npm run build          # type check + vite build into dist/
npm run preview        # optional: serve dist/ on http://localhost:4173 to look at it
```
`dist/` contains `index.html` and `assets/` (hashed file names: each page is its own chunk).

## 5. Upload (Nginx)
Keep each release in its own folder, so rollback is one command:
```bash
RELEASE=$(date +%Y%m%d-%H%M)
ssh deploy@erp.example.com "mkdir -p /var/www/school-erp/releases/$RELEASE"
rsync -az --delete dist/ deploy@erp.example.com:/var/www/school-erp/releases/$RELEASE/
ssh deploy@erp.example.com "ln -sfn /var/www/school-erp/releases/$RELEASE /var/www/school-erp/current"
```

## 6. Nginx
1. Copy `deploy/nginx.conf` to `/etc/nginx/sites-available/school-erp` and edit:
   - `server_name`
   - certificate paths
   - in `Content-Security-Policy`, `connect-src`: your API origin and, if used, your S3 bucket origin
   - the optional `/api/` proxy block, if the API is on the same domain
2. Enable the site and reload:
   ```bash
   sudo ln -s /etc/nginx/sites-available/school-erp /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. **SPA fallback:** `try_files $uri $uri/ /index.html;` makes deep links such as `/fees/report` work after a refresh.
4. **Caching:** `/assets/*` is cached for a year (file names change with each build), while `index.html` is `no-store`, so users get a new release on their next page load. A tab left open across a release that can't load an old chunk shows "Reload to continue".

## 7. HTTPS
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d erp.example.com
```
Certbot renews automatically. Port 80 redirects to HTTPS. HSTS is set in the config; keep it only once HTTPS works.

The **camera** (selfie / class photo attendance) and **location sharing** only work over HTTPS. `Permissions-Policy` allows them for the panel itself.

## 8. Docker (alternative)
```bash
docker build --build-arg VITE_API_BASE_URL=https://api.example.com/api/v1 -t school-erp-web:2026-11-30 .
docker run -d --name school-erp-web -p 8080:80 school-erp-web:2026-11-30
```
The image serves plain HTTP on port 80. Put it behind your HTTPS load balancer or the host's Nginx.

## 9. Verify the connection (smoke test)
Use test accounts, never real student data.
1. Open `https://erp.example.com`: the login page loads with no console errors.
2. In the browser's Network tab, `POST https://api.example.com/api/v1/auth/login/` must answer:
   - **400 / 401** for a wrong password, which proves CORS and the URL are right;
   - not a CORS error or 404.
3. Sign in as each role (super admin, admin, teacher, staff, student, driver):
   - the dashboard loads its numbers;
   - the sidebar shows only that role's modules.
4. Open a deep link directly (e.g. `/attendance/students`) and refresh: it must not 404.
5. Upload a photo (e.g. a student photo) and open a PDF (e.g. a marksheet): this checks the upload size and media URLs.
6. Wait for the access token to expire (60 min) or delete it from memory by reloading. The next call refreshes silently, and "Sign out everywhere" ends the session on other devices.
7. Check the response headers of `/` (CSP, HSTS, X-Frame-Options). Run the site through `https://securityheaders.com` if it is public.
8. On the backend: `GET /health/` and `GET /health/ready/` return 200.

## 10. Roll back
With releases kept side by side (§5):
```bash
ssh deploy@erp.example.com "ls -1 /var/www/school-erp/releases | tail -5"
ssh deploy@erp.example.com "ln -sfn /var/www/school-erp/releases/<previous> /var/www/school-erp/current"
```
No Nginx reload is needed (the path is the same). With Docker, start the previous tag:
```bash
docker rm -f school-erp-web
docker run -d --name school-erp-web -p 8080:80 school-erp-web:<previous-tag>
```
The frontend keeps no server-side state, so a rollback can't lose data. If the backend was also changed, roll it back with its own procedure first.

## 11. After going live
- Keep the last 3–5 releases; delete older ones.
- Re-run `npm run sync-policy` and rebuild whenever `access_policy.py` changes.
- Watch the backend audit log (Audit & requests) for many 401 / 403 / 5xx responses after a release.
