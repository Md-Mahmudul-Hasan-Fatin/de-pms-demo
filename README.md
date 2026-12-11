# DE-PMS: Digital e-Passport Management System (Demo)

A front-end prototype that demonstrates the main workflows from the DE-PMS Software Requirements Specification.

## Features
- **Role-based access control:** login, role-specific tabs, permission checks on every action, 403 screen, audit log of denied attempts
- **Accounts:** citizen self-registration, OTP password recovery (demo code `123456`), admin can disable users, lockout after 3 failed logins
- **Citizen:** apply, upload documents, pay fees (with a simulated failure), track status
- **Officer:** review queue, forward to Police or reject
- **Police:** verify and approve or flag
- **Admin:** users, all applications, audit log
- Email/SMS notification feed, light/dark theme, responsive layout

## Run locally
No build step is needed. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Demo accounts
| Role | Username | Password |
|---|---|---|
| Citizen | citizen01 | citizen123 |
| Officer | officer01 | officer123 |
| Police | police01 | police123 |
| Admin | admin01 | admin123 |

Demo only: credentials are plain text in `app.js`. A real system needs server-side authentication, hashed passwords and server-enforced permissions.

## Demo walkthrough
0. Log in with a demo account; each role sees only its own tabs.
1. As **Citizen**, submit an application, upload the three documents, and pay.
2. Log out and log in as **Officer** and forward it to Police.
3. Log in as **Police** and approve it.
4. Log in as **Admin** for users, all applications, the audit log and the access matrix. Use "Try a restricted action" in any role to see a 403 to see the approved status, or open **Admin** for the audit log.

## Project structure
```
index.html   page markup
style.css    styles and theme tokens
app.js       in-memory state and role views
```

## Notes
State is kept in memory only (resets on refresh). Fees, payment methods and the enrollment slot are demo placeholders, not real values.

## Deploy on GitHub Pages
A workflow in `.github/workflows/pages.yml` publishes the site on every push to `main`. In the repo go to **Settings → Pages → Source: GitHub Actions**.

## License
MIT
