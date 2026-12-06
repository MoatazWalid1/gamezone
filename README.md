# GameZone
Online gaming store for Egypt.
## 🚀 Live API
- **Base URL:** `https://gamezone-production-8f13f9c3.up.railway.app`
- **Health Check:** `GET /api/health`
- **Catalog Endpoints:**
  - `GET /api/v1/categories`
  - `GET /api/v1/products`
  - `GET /api/v1/products/:slug`

## 🛠️ Local Setup (Backend)
1. Navigate to the server directory: `cd server`
2. Install dependencies: `npm install`
3. Add `DATABASE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `.env`
4. Run Prisma & start server: `npx prisma generate && npx prisma migrate deploy && npm start`
5. Run tests: `npm test`
