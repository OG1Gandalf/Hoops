# Turn on email for Hoops (beginner guide)

You do **not** need email for Hoops to work. Team invites, task updates, and sign-in already work inside the app. Follow these steps only when you want Hoops to also send real emails.

---

## 1. Create a free Resend account

1. Open [https://resend.com](https://resend.com) in your browser.
2. Click **Sign up** and create an account (Google sign-in is fine).
3. Confirm your email if Resend asks you to.

---

## 2. Create an API key

1. In Resend, open **API Keys**.
2. Click **Create API Key**.
3. Give it a name like `Hoops`.
4. Copy the key somewhere safe. It looks like `re_` followed by letters and numbers.
5. You will only see the full key once — paste it into Vercel in the next step right away.

---

## 3. Add the key in Vercel, then redeploy

1. Open your Hoops project on [https://vercel.com](https://vercel.com).
2. Go to **Settings** → **Environment Variables**.
3. Add a new variable:
   - **Name:** `RESEND_API_KEY`
   - **Value:** paste the key from Resend
   - Turn it on for **Production** (and Preview if you want).
4. Save.
5. Go to the **Deployments** tab → open the latest deployment → **Redeploy**.
6. Wait until the new deployment is Ready.

Until you verify your own domain (optional step below), Hoops uses Resend’s shared sender. In that **test mode**, emails usually only arrive at the email address of your Resend account — not every teammate yet.

---

## 4. Send to everyone — verified domain

Hoops production is set up for the verified Resend domain **vdsdigitech.com**:

- `EMAIL_FROM` = `Hoops <hello@vdsdigitech.com>`
- `EMAIL_REPLY_TO` = `hello@vdsdigitech.com`

If you change domains later:

1. In Resend, open **Domains** → verify the new domain (DNS records Resend shows).
2. In Vercel → **Environment Variables**, update `EMAIL_FROM` / `EMAIL_REPLY_TO` to addresses on that domain.
3. Redeploy.

---

## 5. Run the database setup once

1. Open your project in [https://supabase.com](https://supabase.com).
2. Go to **SQL Editor**.
3. Open the file `supabase/EMAIL_SETUP.sql` from the Hoops project (ask whoever has the code folder if you need it).
4. Copy **all** of the file.
5. Paste it into the SQL Editor and click **Run**.
6. You should see success. Running it again later is safe.

---

## 6. Send a test email

1. Sign in to Hoops as a **workspace owner or admin** (the Email card is hidden for regular members).
2. Open **Settings** (left sidebar or menu) and **scroll to the bottom**.
3. Find the card titled **Email**.
4. Confirm status is **Test mode** or **Connected** (not “Not connected”).
5. Click **Send test email to me**.
6. Check the inbox for your profile email (and spam folder).

If you do not see an **Email** card at all, the live site may still be on an older version. Wait a few minutes after a deploy, hard-refresh the page (Ctrl/Cmd+Shift+R), and try again while signed in as owner/admin.

If the test arrives, email is working.

---

## Troubleshooting

### Nothing arrives
- Confirm `RESEND_API_KEY` is set in Vercel and you **Redeployed** after adding it.
- In test mode, Resend often only delivers to the Resend account owner’s email. Send the test to that same address, or verify a domain (step 4).
- Confirm you ran `supabase/EMAIL_SETUP.sql` (step 5).
- Check the **Last 10 emails** list in Settings for a red **failed** status and short error text.

### Email goes to spam
- Mark it as “Not spam” once.
- After you verify your own domain (step 4), delivery is usually much better.

### Settings still says “Not connected”
- The key is missing, misspelled, or the app was not redeployed after you added it.
- Double-check the variable name is exactly `RESEND_API_KEY`.
- Redeploy once more and refresh Settings.

### “Only owners and admins…”
- Ask a workspace owner to open Settings → Email, or promote your account to admin on the Team page.
