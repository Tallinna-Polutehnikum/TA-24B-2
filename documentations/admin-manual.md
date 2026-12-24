
### Administrator account setup

No extra command is needed. If no administrator exists, the backend prints a one-time setup code in its terminal. 

Example: `[Nest] 4400  - 24.12.2026, 19:53:20 WARN [AdminSetup] No administrator exists. One-time setup code: *32 character code*`

Open `/admin/login`, choose **First-time setup**, and enter that code to create the first administrator account. If you already registered an employee account, use its existing email and password with the setup code to promote it. The backend automatically creates and saves its authentication secret in the ignored `.bc-runtime` folder.

You can optionally set private `ADMIN_AUTH_SECRET` and `ADMIN_SETUP_KEY` values of at least 32 characters in `backend/.env`; do not commit them. The setup code is accepted only until the first administrator is created. Public registration is then unavailable, and only an administrator account can sign in or use administrative APIs.