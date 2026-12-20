# TechPro storefront API

This Express API stores users, products, carts, and orders in MongoDB Atlas. The storefront is plain HTML/CSS/JavaScript. It uses the public product and account endpoints when available, and a curated local catalog plus local storage for guest shopping when the API is offline.

## 1. Install and configure

From this folder:

```powershell
npm install
```

Create an Atlas database user and allow your development IP in **Atlas → Network Access**. In **Connect → Drivers**, copy the Node.js connection string into `backend/.env` as `MONGO_URI`, replacing the username, password, cluster host, and database name. URL encode special characters in the database password. Never put this URI in frontend files or share it publicly.

Set a private JWT signing secret. Generate one locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste its output into `JWT_SECRET` in `.env`. The checked-in `.env.example` documents the variables; `.env` is ignored by Git. The local `.env` created with this project intentionally has empty Atlas and JWT values, so the API will not start until you fill them in.

For password reset emails, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, and `PASSWORD_RESET_URL`. Without SMTP credentials, the forgot-password route responds that this feature is not configured.

## 2. Run locally

```powershell
npm run dev
```

The API connects to Atlas before it starts listening. Open **http://localhost:5000** to use the existing storefront through the same origin. The health endpoint is **http://localhost:5000/api/health**.

The existing deployed Vercel site is separate from this local API. Before using it with an online backend, change `window.SHOP_API_BASE_URL` in the root `api-config.js` to `https://<your-api-host>/api`, set `CLIENT_URL` on the API to the exact Vercel origin, and use `COOKIE_SAME_SITE=none` plus `COOKIE_SECURE=true` over HTTPS. Then redeploy the frontend. Do not deploy the blank `.env` or database credentials.

## 3. Products and admin

The product API reads the `products` collection. To import the curated TechPro electronics and everyday essentials catalog:

```powershell
npm run seed:products
```

This optional command upserts the catalog shared by the storefront and marks the old `shopease-*` sample fashion records inactive. It does not create sample users or bypass authentication. You can also add products through the admin-only API. To grant the first admin, register that user normally, then change only that user's `role` field to `admin` in Atlas Data Explorer. Public signup never accepts a role.

## 4. API routes

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public; clears cookie |
| POST | `/api/auth/forgot-password` | Public; SMTP required |
| POST | `/api/auth/reset-password` | Public; one-time token required |
| GET | `/api/auth/me` | Signed-in user |
| GET | `/api/users/me` | Signed-in user |
| GET | `/api/products`, `/api/products/:id` | Public |
| POST, PUT, DELETE | `/api/products` and `/api/products/:id` | Admin |
| GET, POST | `/api/cart` | Signed-in user |
| PUT, DELETE | `/api/cart/:id` | Signed-in user; `:id` is a cart item ID |
| POST, GET | `/api/orders` | Signed-in user |
| GET | `/api/orders/:id` | Owner only |
| PATCH | `/api/orders/:id/status` | Admin |

Authentication uses an HttpOnly JWT cookie; the JWT is not stored in localStorage. CORS uses the comma-separated exact origins in `CLIENT_URL`. Orders decrement stock and clear the cart inside a MongoDB transaction, so the Atlas deployment must support transactions. Checkout has no payment gateway: it only creates an order record and does not process or collect payment.

## Verification notes

JavaScript syntax checks and route smoke checks can run without Atlas. Signup/login persistence, product data, carts, orders, and reset emails require a configured Atlas URI and SMTP account. Do not describe those integrations as live until tested against your own credentials.
