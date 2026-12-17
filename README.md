# CareFlow Lite

A simple web-based visit management system for small homecare agencies.

**Student:** Sekento Joy Sein  
**Reg. No:** 252190dit  
**Course:** BIT221 Internet Programming, Final Examination (Industry: Healthcare)

---

## 1. About the project

Small homecare agencies often schedule visits with paper notes, WhatsApp messages and spreadsheets. This leads to missed or double-booked visits, incomplete records and relatives who are not kept informed.

CareFlow Lite puts scheduling, visit notes and a family view in one lightweight, mobile-friendly tool. It is designed for a small agency of about 10 to 30 clients.

## 2. Features

| User | What they can do |
|------|------------------|
| **Admin / coordinator** | Add, view, edit and delete clients, carers and visits. See a dashboard of today's visits, missed visits and a weekly summary. |
| **Carer** | See their own visits on a phone, add visit notes and mark visits complete. |
| **Family member** | Read-only view of visits and notes for their own relative only. |

Other features:
- Role-based login (admin, carer, family)
- **Clash check:** a visit cannot be booked if the carer or the client already has an overlapping visit that day
- Automatic "missed" status for visits that have ended without being completed
- Form validation (required fields, phone format, end time after start time, password length)
- Responsive layout that works on phones, tablets and desktops

## 3. Technologies used

- **HTML5:** page structure, forms, dialog window
- **CSS3:** layout with flexbox and grid, media queries for mobile
- **JavaScript (vanilla):** app logic, validation, DOM manipulation, role-based access
- **localStorage / sessionStorage:** browser storage for data and the login session
- **Web Crypto API (SHA-256):** password hashing

No frameworks, no server and no database are needed.

## 4. Project structure

```
CareFlow_Lite/
├── index.html   # Page structure (login screen, app shell, dialog)
├── style.css    # All styling and responsive rules
├── app.js       # Data, login, pages, forms and event handling
└── README.md    # This file
```

## 5. How to run

**Option A: open the file**
1. Unzip the project.
2. Double-click `index.html`, or in a terminal run:
   - Windows: `start index.html`
   - macOS: `open index.html`
   - Linux: `xdg-open index.html`

**Option B: local web server** (optional)
- With Python: `python -m http.server 8000`, then open <http://localhost:8000>
- With VS Code: install the **Live Server** extension, right-click `index.html` and choose "Open with Live Server"
- With XAMPP: copy the folder into `htdocs`, start Apache, then open <http://localhost/CareFlow_Lite/>

## 6. Demo accounts

All data is synthetic (invented names, addresses and notes). No real person's information is stored.

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Carer | `amina` | `carer123` |
| Carer | `brian` | `carer123` |
| Carer | `grace` | `carer123` |
| Family | `family.margaret` | `family123` |
| Family | `family.samuel` | `family123` |
| Family | `family.edith` | `family123` |

The login page also has buttons that fill in an admin, carer and family account.

## 7. Web development concepts demonstrated

| Feature | Concepts applied |
|---------|------------------|
| Responsive interface | HTML5, CSS3, media queries, flexbox and grid |
| Login and role-based pages | Forms, sessions, password hashing, access control |
| Client, carer and visit records | CRUD operations, JSON data in localStorage |
| Visit clash check | Time-overlap validation on date and time |
| Dashboard and form checks | JavaScript validation, DOM manipulation |
| Security | Output escaping (XSS protection), hashed passwords |

## 8. Resetting the data

Data is saved in your browser. To go back to the sample data:
1. Open the browser's developer tools (F12).
2. Go to **Application** (Chrome/Edge) or **Storage** (Firefox), then **Local Storage**.
3. Delete the entry named `careflow-lite-db`, then refresh the page.

Opening the file directly and using a local server have separate saved data, because the addresses differ.

## 9. Limitations

- Everything runs in the browser, so the data is stored only on that computer and browser.
- Because the checks run in the browser, a determined user could edit the stored data. A real system would enforce them on a server.
- Browser-side SHA-256 hashing is a demo version. A real system would use a server-side method such as bcrypt.

## 10. Future improvements

- PHP and MySQL back end with server-side validation and prepared statements
- GPS clock-in for visits
- Medication records
- SMS or WhatsApp alerts to families
- Payroll and invoicing
- Offline mode
- Exportable PDF reports

## 11. Originality

Products like Birdie, Nourish and Log my Care already exist. This project does not copy them. It is my own simplified design for micro-providers, combining a rota, visit notes and a family view in one lightweight tool.
