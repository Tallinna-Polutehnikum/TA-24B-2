## Admin panel for employees

1. On the main computer, start `bc dev` or `bc build`.
2. On that computer, run `ipconfig` and find its IPv4 address.
3. Open the admin panel using that address:
   - Developer Mode: `http://<server-ip>:5173/admin/login` (or port `4300` if 5173 is busy)
   - Build Mode: `http://<server-ip>:4173/admin/login`
4. Sign in as administrator and open **Employees**.
5. Enter the employee's email and create an invitation. Click the link field, press `Ctrl+C`, and send the link to them.
6. The employee opens the link, creates their account, then signs in at the same admin address.

Create invitations only after opening the panel with the server's IP address. That way, the copied link works from other computers too. Invitations expire after 24 hours.

If another computer cannot open the page, allow Node.js through Windows Firewall on a trusted **Private** network. Keep both computers on the same network; do not expose the panel to the internet.

If this is the first setup, use the one-time code printed in the backend terminal to create the administrator account.

Staff can manage tickets and club applications. Only administrators can manage employees, promo codes, delete tickets, or edit site content. Site content editing is available only in Developer Mode.
