# Putting the app on Google Play

The Android app (`android/`) is a **Trusted Web Activity**. It opens the website
full screen in Chrome, with no address bar, and has its own icon, splash screen
and Play listing. This is Google's recommended way to ship a web app on Play.

- **Updates are instant.** Anything you push to the website is in the app the
  next time someone opens it. You only upload a new app build to Play if you
  change `android/` itself (name, icon, colours).
- **One code base.** Sign-in, sync, offline use and downloads all work the same
  as on the website.

You do the steps marked **(you)**. Everything else is already in the repository.

---

## 1. Add the upload key to GitHub (you, once)

Play requires every build to be signed. I created an *upload key* for you and
sent you two files: `upload-key.jks` and `github-secrets.txt`.

1. Save both somewhere private and backed up, such as your Google Drive.
   **Never** commit them to this repository, which is public. If you lose the
   key, Play support can reset it, but that takes a few days.
2. On GitHub, open the repository's **Settings → Secrets and variables →
   Actions → New repository secret**, and add the four secrets listed in
   `github-secrets.txt`:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_PASSWORD`
   - `ANDROID_KEY_ALIAS`

## 2. Build the app

On GitHub, go to **Actions → Android app → Run workflow**. After about 3
minutes, open the run and download the file under **Artifacts**. It contains:

- `alpha-diary-N.aab`: the file you upload to Play.
- `alpha-diary-N.apk`: install this on your own phone to try the app first.
  Allow "install unknown apps" when Android asks.

Every run gets a higher version number automatically, which Play requires.

## 3. Remove the address bar (you, once)

Android only shows the app full screen once the website proves it owns the app.
It checks for a file at **the root of the domain**:
`https://sahil20888-netizen.github.io/.well-known/assetlinks.json`. Until then
the app still works, but shows a thin address bar at the top.

The site lives at `/card/`, so that file has to come from a second repository
named **`sahil20888-netizen.github.io`**. Create it as a public repository with
Pages turned on, and add two files:

- `.nojekyll`: an empty file. Without it, GitHub Pages hides folders that start
  with a dot.
- `.well-known/assetlinks.json`: copy it from this repository
  (`.well-known/assetlinks.json`).

**After your first upload to Play**, go to **Play Console → your app → Test and
release → App integrity → App signing**. Copy the **App signing key
certificate SHA-256** and add it to `sha256_cert_fingerprints` in that file,
next to the upload key's fingerprint. Play re-signs the app with its own key,
and that is the key phones see.

If you later buy your own domain (for example `alphadiary.in`), you can drop
the second repository. Point the domain at the Pages site, put
`assetlinks.json` in `.well-known/` there, and change `webUrl` in
`android/twa.properties`.

## 4. Google Play Console (you)

1. **Create a developer account** at <https://play.google.com/console>. It costs
   a one-time US$25. You can register as:
   - **Personal**: identity check only. New personal accounts must run a
     **closed test with at least 12 testers for 14 days in a row** before
     they can publish to everyone. Friends who trade are ideal testers.
   - **Organisation**: needs a registered business and a D-U-N-S number. No
     12-tester rule.
2. **Create app**: name "Alpha Diary – Trade Journal", app (not game), free.
   The listing can say the app is free with optional Pro features.
3. **Store listing**: use the images in `android/store/`:
   - App icon: `icon-512.png`
   - Feature graphic: `feature-graphic.png`
   - Phone screenshots: `phone-*.png`

   Short description (80 characters at most), for example: *Know if you're beating
   the market. Trade journal with real charges vs Nifty.* (see
   `docs/BRAND.md` for more taglines and the full description)
   - **Contact details → Email**: `alphadiary.official@gmail.com`. Create the
     Play Console developer account with this address too.
4. **App content**, which Play requires:
   - **Privacy policy URL**: `https://sahil20888-netizen.github.io/card/privacy.html`
     (it shows the contact email set as `supportEmail` in `config.js`).
   - **App access**: if sign-in is on, give reviewers a test account email and
     tell them they will receive a code. Alternatively, make the account Pro in
     Supabase and say that all features work without signing in.
   - **Ads**: no ads.
   - **Content rating**: fill in the questionnaire (reference/finance tool).
     The result is normally rated for everyone.
   - **Target audience**: 18 and over.
   - **Financial features**: choose that the app does not provide financial
     services. It is a personal record-keeping tool, with no trading, loans or
     advice.
   - **Data safety**:
     - Collected: *email address* (account management) and *other financial
       info: user's trade records* (app functionality). Both are encrypted in
       transit, the journal is also end-to-end encrypted, and users can ask
       for deletion.
     - Not shared with third parties. No location, contacts, device IDs or
       analytics.
     - Purchase history: collected only if payments are on.
5. **Testing → Closed testing**: upload the `.aab` and add your testers' emails.
   After 14 days, apply for production.

## 5. Payments inside the Play app

Google Play requires its own billing system for paid digital features bought
*inside* a Play app, and forbids pointing users to other ways to pay. So:

- **In the Android app, the Pay buttons are hidden.** It says "Purchases are not
  available in the Android app". The free trial and Pro bought on the website
  both work in the app, because they belong to the account. The app detects
  itself from its launch address (`?src=twa`).
- On the website, Razorpay works as before.

If you later want people to buy inside the app, the two routes are:
1. **Google Play Billing**: a subscription product in Play Console, plus the
   Digital Goods API in the web app (android-browser-helper supports it).
   Google takes 15% of the first US$1M each year.
2. **User choice billing (India)**: you enrol in Play Console, then offer
   Razorpay next to Play Billing at a slightly lower Google fee.

Ask me when you get there.

## Changing app details

Edit `android/twa.properties` (app name, colours, web address, version name)
and run the workflow again. **`applicationId` can't change after the first
upload**: it is the app's permanent ID on Play
(`io.github.sahil20888netizen.journal`). If you want a different one, change it
before you upload for the first time, and update `.well-known/assetlinks.json` to
match.
