# Vastré Collection — Full Stack Store

Ek complete women's fashion e-commerce website: **Node.js + Express backend**, **SQLite database**, **customer storefront**, aur **admin dashboard** — sab kuch is folder mein hai.

---

## Ismein kya-kya hai

- **Customer storefront** (`public/index.html`) — products database se live load hote hain, cart, checkout (Address → Payment → Confirm), order tracking.
- **Admin dashboard** (`public/admin.html`) — login karke products add/edit/delete karo, unki photo upload karo, orders dekho aur unka status (placed/shipped/delivered) aur payment status update karo.
- **Backend API** (`server.js` + `routes/`) — Express server jo database se products/orders manage karta hai.
- **Database** (`db/vastre.db`) — SQLite file, automatically ban jaati hai jab aap server pehli baar chalate ho, saath hi 16 starter products aur ek admin account bhi seed ho jaate hain.

**Default admin login:** `admin` / `vastre@123` — **isse pehli baar login karte hi Settings tab se change kar dena.**

---

## 1. Apne computer par chalane ke liye (testing ke liye)

Aapke computer mein [Node.js](https://nodejs.org) (version 22.13 ya usse upar) installed hona chahiye — LTS version download karo nodejs.org se. Yeh project Node ke built-in database (`node:sqlite`) ka use karta hai, isliye **koi Visual Studio / C++ build tools install karne ki zaroorat nahi hai** — `npm install` seedha chal jayega.

```bash
cd vastre-fullstack
npm install
cp .env.example .env
npm start
```

Ab browser mein kholo:
- Store: **http://localhost:3000**
- Admin: **http://localhost:3000/admin.html**

---

## 2. Website ko INTERNET par LIVE karne ke liye (business shuru karne ke liye)

Sabse aasan aur **free** tareeka — **Render.com** istemal karo:

1. [render.com](https://render.com) par free account banao (GitHub se sign up kar sakte ho).
2. Is poore `vastre-fullstack` folder ko ek GitHub repository mein upload karo (GitHub par "New Repository" banao, phir folder ke andar `git init`, `git add .`, `git commit -m "vastre collection"`, `git push` karo — ya GitHub Desktop app se drag-drop kar do).
3. Render dashboard mein **"New +" → "Web Service"** click karo, apni GitHub repo select karo.
4. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. **Environment Variables** section mein yeh add karo (bahut zaroori — security ke liye):
   - `ADMIN_USER` = apna admin username
   - `ADMIN_PASS` = ek strong password
   - `JWT_SECRET` = koi bhi lamba random text (jaise `xk29Pq8vM3nR7tY1wZ5cB4dF6hJ0kL2`)
6. **"Create Web Service"** click karo. 3-5 minute mein aapki site live ho jayegi, jaise: `https://vastre-collection.onrender.com`

**Apna khud ka domain lagana ho** (jaise `www.vastrecollection.com`): Render ke "Custom Domain" section mein jaake apna khareeda hua domain (GoDaddy/Hostinger se) connect kar sakte ho — Render isme step-by-step guide deta hai.

**Alternative:** Railway.app aur Hostinger (Node.js hosting plan) bhi isi tarah kaam karte hain agar Render pasand na aaye.

⚠️ **Zaroori baat:** Free hosting plans par SQLite database kabhi-kabhi restart hone par reset ho sakta hai. Business serious ho jaane par ek "persistent disk" add karna (Render isse paid plan mein deta hai) ya PostgreSQL database mein switch karna behtar rahega — jab aap us stage tak pahunchein to bata dena, main woh bhi set up kar dunga.

---

## 3. Real payments (UPI/Card/NetBanking) chalu karne ke liye

Abhi **Cash on Delivery (COD) fully working hai** — order place hote hi database mein save ho jaata hai.

Real online payment lene ke liye:

1. [Razorpay](https://razorpay.com) (ya PayU/Cashfree) par apne business ke documents (PAN, bank account) se merchant account banao.
2. Wahan se `Key ID` aur `Key Secret` milega.
3. `.env` file mein daalo:
   ```
   RAZORPAY_KEY_ID=your_key_id
   RAZORPAY_KEY_SECRET=your_key_secret
   ```
4. `routes/orders.js` file mein **"RAZORPAY INTEGRATION POINT"** likha hua comment dhundo — wahan poora code likha hua hai jo Razorpay se jodne ke liye chahiye, bas uncomment karke Razorpay npm package install karna hoga (`npm install razorpay`).

Yeh step thoda technical hai — jab aapka Razorpay account ban jaaye, mujhe bata dena, main yeh integration khud complete karke test bhi kar dunga.

---

## 4. Product photos add karna

Admin panel (`/admin.html`) mein login karke:
- **Products tab → "+ Add Product"**
- Naam, category, price, MRP bharo, aur apni asli product photo upload karo (jpg/png/webp, 5MB tak).
- Photo na do to ek elegant placeholder icon dikhega.

---

## Folder Structure

```
vastre-fullstack/
├── server.js              → main server file
├── db/database.js         → database setup + starter data
├── routes/
│   ├── auth.js             → admin login
│   ├── products.js         → product APIs
│   └── orders.js           → order APIs (Razorpay integration point yahin hai)
├── public/
│   ├── index.html          → customer storefront
│   ├── admin.html          → admin dashboard
│   └── logo.jpg            → your Vastré Collection logo
├── uploads/                → product photos upload yahan save hote hain
├── .env.example            → environment variables ka template
└── package.json
```

---

Koi bhi step mein atak jao (deploy karte time error aaye, GitHub samajh na aaye, ya kuch aur), bas mujhe screenshot ya error message bhej dena — main step-by-step guide karunga.
