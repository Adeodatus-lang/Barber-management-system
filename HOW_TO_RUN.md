# Barber Management System — How to Run in VS Code

---

## Prerequisites

Make sure the following are installed on your machine before starting:

| Tool | Version | Download |
|------|---------|----------|
| Java JDK | 21 | https://adoptium.net |
| Node.js | 18+ | https://nodejs.org |
| PostgreSQL | 17 | Already installed on this PC |
| VS Code | Latest | https://code.visualstudio.com |

### Recommended VS Code Extensions
Install these from the Extensions panel (`Ctrl + Shift + X`):
- **Extension Pack for Java** (by Microsoft)
- **Spring Boot Extension Pack** (by VMware)
- **ES7+ React/Redux/React-Native snippets**

---

## Step 1 — Open the Project

```
File → Open Folder → Select: BarberManagementSystem_26507
```

---

## Step 2 — Check PostgreSQL is Running

1. Press `Win + R`, type `services.msc`, press Enter
2. Find **postgresql-x64-17**
3. Status must be **Running** — if not, right-click → **Start**

**Database details:**
```
Host     : localhost
Port     : 5432
Database : barber_management_db
Username : postgres
Password : coding123#
```

---

## Step 3 — Open Two Terminals in VS Code

Press `` Ctrl + ` `` to open the terminal, then click the **+** icon to open a second terminal.

You should have:
- **Terminal 1** → for the Backend
- **Terminal 2** → for the Frontend

---

## Step 4 — Run the Backend (Terminal 1)

Make sure you are in the **project root folder** (where `pom.xml` is).

```bash
./mvnw spring-boot:run
```

**Wait for this message before moving on:**
```
Barber Management System Started Successfully!
Tomcat started on port 8080
```

> Takes about 15–30 seconds to start.

---

## Step 5 — Run the Frontend (Terminal 2)

First, navigate to the frontend folder:

```bash
cd BARBER-FRONTEND-main
```

Install dependencies (first time only):

```bash
npm install
```

> If `npm install` fails with an SSL error, run this first:
> ```bash
> npm config set strict-ssl false
> ```
> Then run `npm install` again.

Start the frontend:

```bash
npm run dev
```

**Wait for this message:**
```
ROLLDOWN-VITE v7.2.5  ready in 839 ms
➜  Local:   http://localhost:5174/
```

---

## Step 6 — Open the App in Browser

```
http://localhost:5174
```

---

## Step 7 — Log In

Use one of these test accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@barber.com | admin123 |
| Barber | barber@barber.com | barber123 |
| Customer | customer@barber.com | customer123 |

### OTP Login Flow:
1. Enter your **email** and **password** → click **Log In**
2. Switch to **Terminal 1** (backend terminal)
3. Look for this output:
   ```
   =================================================
     OTP for admin@barber.com: 123456
     Expires at: 2026-05-11T15:00:00
   =================================================
   ```
4. Copy the **6-digit code**
5. Paste it in the browser → click **Verify Code**
6. You are now logged in ✓

> OTP expires in **10 minutes**. If it expires, just log in again.

---

## Quick Reference — All Commands

```bash
# ── BACKEND (run in project root) ──────────────────────
./mvnw spring-boot:run

# ── FRONTEND (run in BARBER-FRONTEND-main folder) ───────
cd BARBER-FRONTEND-main
npm install          # first time only
npm run dev

# ── STOP BOTH SERVERS ───────────────────────────────────
# Press Ctrl + C in each terminal
```

---

## URLs

| Service | URL |
|---------|-----|
| Frontend (App) | http://localhost:5174 |
| Backend (API) | http://localhost:8080/api |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Port 8080 already in use` | Run: `netstat -ano \| findstr :8080` then `taskkill /PID <pid> /F` |
| `Port 5174 already in use` | Vite will auto-try 5175, 5176 — check terminal for actual URL |
| `npm install` fails | Run `npm config set strict-ssl false` then retry |
| Can't connect to database | Check PostgreSQL is running in `services.msc` |
| OTP expired | Log in again to get a fresh OTP |
| Backend won't start | Make sure Java 21 is installed: `java -version` |
| Blank page in browser | Make sure backend is running first, then refresh |

---

## Database Tables

The following tables are automatically created by Hibernate on first run:

| Table | Description |
|-------|-------------|
| `users` | All system users (admin, barber, customer) |
| `barbers` | Barber profiles linked to users |
| `customers` | Customer profiles linked to users |
| `services` | Available barbershop services |
| `appointments` | Booked appointments |
| `user_profiles` | Extended user profile info |
| `location` | Rwanda location hierarchy |
| `barber_services` | Many-to-many: barbers ↔ services |

---

*Generated for BarberManagementSystem_26507*
