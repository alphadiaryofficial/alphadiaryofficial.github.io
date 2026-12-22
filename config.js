// Settings for selling Alpha Diary as a service.
// Leave supabaseUrl empty to run it as a personal app: no sign-in, everything unlocked, data only in this browser.
// To turn on accounts, cloud sync and payments, follow docs/SELLING-SETUP.md and fill these in.
// These values are public by design (they are visible in any browser); never put a secret key here.
window.APP_CONFIG = {
  appName: 'Alpha Diary',

  // Supabase → Project Settings → API: "Project URL" and the "anon public" key
  supabaseUrl: '',
  supabaseAnonKey: '',

  // Free trial for new accounts, in days: only the number shown in the app.
  // The real trial length is set in supabase/migrations/…sql (handle_new_user).
  trialDays: 14,

  // Plans shown in the app. Prices are only for display: the amount charged is set on the server
  // in supabase/functions/_shared/payments.ts (PLANS). Keep the two the same.
  plans: [
    { id: 'monthly', name: 'Pro monthly', price: 199, per: 'month' },
    { id: 'yearly', name: 'Pro yearly', price: 1499, per: 'year', note: 'Save 37%' },
  ],

  // Live prices for everyone: the "Publish to web" CSV link of your copy of live-prices-sheet.xlsx
  // (Prices tab, ends in output=csv). Every device uses it until someone connects their own sheet in Settings.
  pricesSheetUrl: 'https://docs.google.com/spreadsheets/d/1iOGow_WDr-M0jWchlinuKxisEqV2BJkSLks_Zp3S_-k/edit',

  // Shown on the plans card and paywalls
  supportEmail: 'alphadiary.official@gmail.com',
};
