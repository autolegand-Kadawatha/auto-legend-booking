/* AUTO LEGEND booking - site configuration
 *
 * FINAL GitHub-only mode (default): submissionMode "whatsapp".
 * The customer form opens WhatsApp to the shop number with the full
 * booking message ready to send (photos are attached in the chat).
 * No server/database needed. The shop WhatsApp chat is the record -
 * keep about a month of chats, then archive/delete older ones.
 *
 * Two links: the plain site link (root URL - this is what every QR
 * code encodes, old and new) opens the customer language gate +
 * booking form; the staff/admin link is the root URL + "admin/" and
 * opens the admin panel password screen. See README "Two links".
 *
 * Optional upgrade: fill the two Supabase values below and the site
 * automatically switches to database mode (bookings + photos stored
 * centrally, real admin login). See README.md.
 */
window.AL_CONFIG = {
  supabaseUrl: "",        // e.g. "https://abcd1234.supabase.co"
  supabaseAnonKey: "",    // Settings > API > anon public key
  submissionMode: "whatsapp", // "whatsapp" = final GitHub-only mode (see above)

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
