## Admin panel for employees

1. On the main computer, start `bc dev` or `bc build`.
2. On that computer, run `ipconfig` and find its IPv4 address.
3. Open the admin panel using that address:
   - Developer Mode: `http://<server-ip>:5173/admin/login` (or port `4300` if 5173 is busy)
   - Build Mode: `http://<server-ip>:4173/admin/login`
4. Sign in as Manager or Administrator and open **Employees**.
5. Enter the employee's email and create an invitation. Click the link field, press `Ctrl+C`, and send the link to them.
6. The employee opens the link, creates their account, then signs in at the same admin address.

Create invitations only after opening the panel with the server's IP address. That way, the copied link works from other computers too. Invitations expire after 24 hours.

If another computer cannot open the page, allow Node.js through Windows Firewall on a trusted **Private** network. Keep both computers on the same network; do not expose the panel to the internet.

If this is the first setup, use the one-time code printed in the backend terminal to create the Manager account with `samircibis2008@gmail.com`. An existing Administrator account with this email is promoted to Manager automatically.

Staff can manage tickets, purchased vouchers, and club applications. Administrators and the Manager can manage employees, promo codes, delete tickets and purchased vouchers, and edit site content. Administrators can change employee roles and disable employee accounts, but cannot change or disable Administrators or the Manager. The Manager can also change or disable Administrator accounts. The Manager account cannot be disabled or demoted. Other site content editing is available only in Developer Mode.

Employees can view promo codes but cannot add, edit, deactivate, or delete them. Administrators and the Manager can create percentage discounts, limit them to tickets or vouchers, set optional expiry dates and usage limits, edit them, and deactivate them. Use **Delete permanently** to remove an obsolete promo code from the database; this cannot be undone. Existing orders retain their recorded discount details. Customers apply an available code during checkout; its discount and usage limit are checked again when the order is placed.

