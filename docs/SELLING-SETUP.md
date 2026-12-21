# Selling the journal: accounts, cloud sync and payments

Out of the box the app is a personal tool: no sign-in, every feature on, data
only in the browser. Fill in `config.js` and it becomes a product:

- **Sign-in** with an emailed 6-digit code (no passwords), through Supabase.
- **Cloud sync**: each user's journal is saved in their account and follows them
  to any phone or computer. If two devices both changed it, the app asks which
  copy to keep (or keeps both).
- **Free trial** of Pro for every new account (14 days by default).
- **Pro plans** paid once through Razorpay (UPI, cards, netbanking). Paying again
  adds the time on. There is no auto-renewal.

| Free (signed in or not) | Pro (trial or paid) |
| --- | --- |
| Trades, positions, funds, charges, diary | Everything in Free |
| Imports from CSV, Google Sheet prices | Cloud sync across devices |
| Download / restore a full backup file | Daily M2M report |
| | Benchmark comparison (Nifty, flexi-cap funds) |
| | Analytics and top performers |
| | CSV downloads, Google Drive auto-backup |

Prices are set on the **server** (`supabase/functions/_shared/payments.ts`,
`PLANS`). The prices in `config.js` are only what the page shows, so keep the two
the same. Nobody can pay less by editing the page.

Costs: the Supabase free tier covers the first few hundred users. Razorpay takes
about 2% of each payment and has no monthly fee.

---

## 1. Supabase (accounts and data)

1. Create a project at supabase.com. Pick the **Mumbai (ap-south-1)** region
   and save the database password somewhere safe.
2. **SQL Editor → New query**: paste all of
   `supabase/migrations/20261221000000_accounts_sync_payments.sql` and run it.
   It creates the `profiles`, `journals` and `payments` tables with row-level
   security, so each user can only read their own rows. All writes go through
   checked functions. It is safe to run again.

   Then run `supabase/migrations/20261222000000_end_to_end_encryption.sql` the
   same way. It turns on end-to-end encryption (see below).
   - To change the trial length, edit `interval '14 days'` in `handle_new_user`
     and `trialDays` in `config.js`.
3. **Authentication → URL Configuration**:
   - Site URL: `https://sahil20888-netizen.github.io/card/` (or your own domain).
   - Redirect URLs: add the same URL.
4. **Authentication → Email Templates → Magic Link**: put the code in the email,
   for example:
   ```html
   <h2>Your sign-in code</h2>
   <p>Enter this code in the trade journal: <b style="font-size:22px">{{ .Token }}</b></p>
   <p>Or <a href="{{ .ConfirmationURL }}">sign in with this link</a>.</p>
   ```
   Do the same in the **Confirm signup** template, because a user's first
   sign-in uses that one.
5. **Authentication → SMTP**: Supabase's built-in email only sends a few
   emails an hour. Before launch, connect a real sender such as Resend, Brevo,
   Amazon SES or Zoho.
6. **Project Settings → API**: copy the **Project URL** and the **anon public**
   key into `config.js`:
   ```js
   supabaseUrl:'https://abcd1234.supabase.co',
   supabaseAnonKey:'eyJhbGciOi…',
   supportEmail:'you@yourdomain.com',
   ```
   Both are meant to be public, because the database rules protect the data.
   **Never** put the `service_role` key, or any Razorpay secret, in `config.js`
   or anywhere in this repository.

## 2. Razorpay (payments)

1. Sign up at razorpay.com and complete KYC. Activating live payments needs a
   website with these pages, which Razorpay checks:
   - **Terms and conditions**
   - **Privacy policy**: say what you store (email, journal data in Supabase,
     Mumbai region)
   - **Refund and cancellation policy**
   - **Contact us**: email, phone and address
   - **Pricing**
   You can host them as extra pages in this repository, for example `terms.html`.
2. Start in **Test mode**. Go to **Account & Settings → API Keys**, generate a
   key, and copy the Key ID (`rzp_test_…`) and the Key Secret.

## 3. Payment functions (Supabase Edge Functions)

Install the Supabase CLI
(<https://supabase.com/docs/guides/cli>), then run this from the repository
folder:

```bash
supabase login
supabase link --project-ref abcd1234          # your project ref
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=xxxx \
  RAZORPAY_WEBHOOK_SECRET=choose-a-long-random-string \
  ALLOWED_ORIGINS=https://sahil20888-netizen.github.io
supabase functions deploy create-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
```

Then, in Razorpay, go to **Account & Settings → Webhooks → Add new webhook**:

- URL: `https://abcd1234.supabase.co/functions/v1/razorpay-webhook`
- Secret: the same `RAZORPAY_WEBHOOK_SECRET`
- Events: `payment.captured` and `order.paid`

How a payment is credited:

1. The app asks `create-order` for an order. The server sets the amount.
2. Razorpay Checkout opens. When the user pays, `verify-payment` checks
   Razorpay's signature and adds the plan's days.
3. If the user closes the tab before that, the webhook credits it anyway.
   Crediting happens once per payment, so getting both is fine.

## 4. Test, then go live

1. Push `config.js`. Open the site, sign in with your own email, and check that
   your trial shows in the header.
2. Pay in test mode with a Razorpay
   [test card](https://razorpay.com/docs/payments/payments/test-card-details/)
   or the test UPI ID `success@razorpay`. Pro should switch on within a few
   seconds, and the payment should appear under Settings → Account and in the
   `payments` table.
3. Open the site on a second device, sign in, and check that your journal
   appears.
4. To go live, swap in the `rzp_live_…` keys
   (`supabase secrets set RAZORPAY_KEY_ID=… RAZORPAY_KEY_SECRET=…`), add a
   webhook in live mode, and update `ALLOWED_ORIGINS` if you move to your own
   domain.

**Giving someone Pro for free** (yourself, a friend, a refund case): in Supabase,
go to **Table Editor → profiles**, find the row and set `pro_until` to a later
date (for example `2030-01-01`) and `plan` to `pro`.

**Refunds**: refund in the Razorpay dashboard, then set that user's `pro_until`
back.

## 5. Before charging money: check these

- **Market data licence.** The daily report uses NSE end-of-day files, which
  a GitHub Action downloads into this repository. Using them for your own
  journal is one thing. Selling a product built on them may need a data licence
  from NSE (see NSE's "Data & Analytics" terms), or a licensed data vendor.
  Benchmark NAVs come from the free mfapi.in. Check its terms too, or switch to
  AMFI's own NAV file.
- **No advice.** The app is a record-keeping tool. Don't describe it as giving
  stock tips or recommendations, which would need SEBI registration. Say this
  in the Terms.
- **GST.** Once yearly turnover passes the threshold, you need GST
  registration, and Razorpay invoices should carry GST.
- **Privacy.** Users' journals are financial data. Keep the `service_role` key
  secret, turn on two-factor sign-in for your Supabase and Razorpay accounts,
  and answer data-deletion requests (the user can delete their cloud copy from
  Settings, and you can delete the account under Authentication → Users).

## How it fits together

| Piece | Where |
| --- | --- |
| App settings (public) | `config.js` |
| Sign-in, sync, plans screen, Pro gates | `index.html` (search for `accounts, cloud sync`) |
| Supabase JS client (MIT) | `vendor/supabase.js` |
| Tables, security rules, trial, save/credit functions | `supabase/migrations/…sql` |
| Order, verify and webhook handlers | `supabase/functions/` |

### End-to-end encryption

Every synced journal is encrypted in the user's browser before upload, so
**you, as the owner, can't read users' journals**, and neither can Supabase or
anyone who gets into the database.

- **How it works.** The first time a user syncs, they choose a passphrase and
  get a recovery key. The journal is encrypted with a random AES-256 key. The
  database stores that key only locked with the passphrase (PBKDF2-SHA256,
  600,000 rounds) and with the recovery key (table `vaults`).
- **The server refuses plain text.** `save_journal` rejects any journal that
  isn't encrypted with the user's current key.
- **What a user does on each device.** On a new device they type the
  passphrase once; signed-in devices remember the key until sign-out. They can
  change the passphrase or make a new recovery key from Settings, without
  re-uploading anything.
- **What is not encrypted.** The user's email, plan and payments are plain, as
  they are needed for sign-in and billing.
- **You can't recover a lost journal.** If a user loses both their passphrase and
  their recovery key, the cloud copy is gone. They can "start over" from any
  device that still has the journal. Tell users this in your FAQ. The app
  already warns them when they set it up.

### Sync details

The whole journal is saved as one JSON document per user, with a
version number. A save only succeeds if it is based on the latest version, so
one device can't silently overwrite another's changes. When versions clash, the
app asks the user what to keep. Changes save 3 seconds after the last edit, and
the app checks for changes from other devices when you return to the tab.
