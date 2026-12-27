/* AUTO LEGEND booking - site configuration
 *
 * LIVE (no server rent): fill the two Supabase values below.
 * Until they are filled, the site runs in DEMO mode and bookings are
 * stored only in the visitor's own browser (localStorage). That is for
 * testing the design/admin panel on one device only - connect Supabase
 * before printing the QR code (see README.md).
 */
window.AL_CONFIG = {
  supabaseUrl: "",        // e.g. "https://abcd1234.supabase.co"
  supabaseAnonKey: "",    // Settings > API > anon public key

  // DEMO MODE ONLY: SHA-256 of the temporary admin password.
  // (When Supabase is connected, admin login uses Supabase Auth instead
  //  and this value is not used.) To change it, run README instructions.
  demoPasswordHash: "e372a3023ed872de52f272281368c167806d03f3c919b58278792649fef83634",

  shop: {
    phoneDisplay: "076 527 6052",
    phoneIntl: "94765276052",          // country code + number, no "+"
    whatsapp: "94765276052",
    address: "No. 35/1, Kirillawala, Kadawatha 11850",
    mapsUrl: "https://share.google/uDU6ygRlWhQ3AYp3T",
    websiteUrl: "https://www.autolegendsl.com/",
    hoursText: "Open until 7:00 PM"
  }
};
