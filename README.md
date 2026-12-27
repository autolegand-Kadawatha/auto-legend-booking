# AUTO LEGEND — QR Booking System

Customer booking form + hidden workshop admin panel for **AUTO LEGEND**
(Kirillawala, Kadawatha). Designed to match <https://www.autolegendsl.com/>:
black `#050505` / red `#e00000`, Oswald + Inter fonts, own logo and workshop photos.

**No server rent.** Architecture:

```
Customer invoice QR
        |
        v
GitHub Pages (free static site)  -->  Supabase (free tier)
index.html  (booking form)           - bookings table (database)
admin/index.html (hidden panel)      - vehicle-photos bucket (photos)
                                     - Auth (admin login) + RLS security
```

GitHub Pages walin data save karanna baa. Ekai free Supabase ekak connect
karanne. Supabase free tier eka me shop ekata athi — rent ekak nehe.

---

## Final mode (GitHub only, no Supabase needed)

`js/config.js` ships with `submissionMode: "whatsapp"` — this is the final
mode (the Supabase diagram above is the optional upgrade path):

- Customer fills the form and taps **Send booking**.
- WhatsApp opens with the full booking message addressed to the shop
  number (076 527 6052). The customer presses **Send** in WhatsApp.
- Vehicle/bill photos cannot travel inside a wa.me link, so the customer
  attaches them in that same WhatsApp chat (the message says how many).
- The shop WhatsApp chat is the record. Keep about a month of chats,
  then archive/delete older ones. No database, no server rent.
- A copy of same-device submissions is also kept in browser
  localStorage so the admin panel can show tests / same-device bookings.
  Real customer bookings arrive on WhatsApp.

**Optional later upgrade:** fill `supabaseUrl` + `supabaseAnonKey` in
`js/config.js` (see "Connect Supabase" below) and the site automatically
switches to central database mode with real admin login.

## Passwords (same interface, two roles)

- **Customers:** no password. Anyone with the QR link opens the booking
  form directly after choosing a language. Each customer sees a blank
  form; their booking goes only to the shop WhatsApp, so one customer's
  typed data is never shown to another customer.
- **Admin (shop):** the hidden `/admin/` link needs the admin password
  (given to the shop owner by chat; only its hash is in `js/config.js`).
  Admin can view same-device bookings, edit phone numbers and statuses,
  and the panel **auto-locks after 5 minutes** idle so one customer's
  data is not left visible to the next person on a shared device.
  The same admin login also appears as the **Admin Only** card on the
  customer page itself (one interface: customers use the form above,
  staff unlock Admin Only below it); the direct `/admin/` link also works.
- Honest limit: on a static GitHub Pages site the admin password is a
  casual-access deterrent, not server-side security. For hard security
  use Supabase database mode.

## Two links (customer link vs staff/admin link)
- **Customer/QR link:** `https://autolegand-kadawatha.github.io/auto-legend-booking/` (plain root) -> language select -> booking form. ඕනෑම QR card එකක් (පරණ එකైనත්, අලුත් එකైనත්) scan කළාම මේ customer page එකටම එනවා — password අහන්නේ නෑ. WhatsApp share buttons walin yawanne me link eka. (අලුත් card එකේ තියෙන `?book=1` link එකකුත් වැඩ කරනවා — root page එක param එක නොසලකා customer page එකම පෙන්වනවා.)
- **Staff/admin link:** `https://autolegand-kadawatha.github.io/auto-legend-booking/admin/` -> admin panel password screen. Staffලා bookmark කරගන්න / WhatsApp එකේ save කරගන්න ඕනේ මේ link එක. Admin panel එකේ "Admin link WhatsApp එකට" button එක යවන්නේ මේ link එක (text message එකත් එක්ක).

### Booking ID සහ Admin Link එක (?id=)
- Customer submit කළාම unique Booking ID එකක් (`AL-...`) හැදෙනවා. දත්ත save වුණාට පස්සේ (Database එකට — Supabase connect කරලා නම්; නැත්නම් මේ device එකේ) WhatsApp message එක auto-open වෙනවා.
- WhatsApp message එකේ: නම, දුරකථනය, වාහනයේ විස්තර, සම්පූර්ණ booking විස්තරය, සහ **Admin Link** එක: `https://autolegand-kadawatha.github.io/auto-legend-booking/admin/?id=AL-XXXX` (encode වෙලා, click කරන්න පුළුවන්).
- Shop එකෙන් ඒ link එක click කළාම: password screen → password දැම්මට පස්සේ ඒ booking එක dashboard එකේ highlight වෙලා පේනවා. (Database connect කරලා නැත්නම් ඒ booking එක තියෙන්නේ ඒ device එකේ විතරයි — WhatsApp message එකේම සම්පූර්ණ විස්තර තියෙනවා.)
- Database එකෙන් save වෙන විදිහට සහ customer ට ආයේ වෙනස් කරන්න බැරි විදිහට (anon insert-only): පහල "2) Supabase free connect karanna" බලන්න.

## Customer flow (QR eken enawa)

1. Customer invoice eke thiyena QR eka scan karanawa -> `index.html`
2. Name, WhatsApp number, vehicle (make/model + plate), preferred date/time,
   ona weda (services), work details, vehicle photos (up to 5) purawanawa
3. Submit kalama details + photos Supabase walata save wenawa, customer ta
   reference code ekak (e.g. `AL-XXXXXX`) hawenawa
4. Shop eken admin panel eken balala customer ta **Call / WhatsApp** karanawa,
   status eka `New -> Called -> Confirmed -> Done` kiyala update karanawa

## Admin panel (hidden)

- URL: `<site-url>/admin/` — public site eke link karala nehe, Google walata
  `noindex` + `robots.txt` walin block karala thiyanawa.
- Live mode (Supabase): real login = shop email + password (Supabase Auth).
  Visitors ta puluwan dewal: booking ekak **insert karana eka witharai**
  (RLS policy). Bookings/photos balanna puluwan signed-in admin ta witharai.
- Dashboard eke live **Sri Lanka time (Asia/Colombo)** clock eka, stats,
  search/filter, Call + WhatsApp buttons, photo viewer thiyanawa.
- New bookings panel eke auto-refresh wenawa (every 60s, live mode).

---

## 1) Test karanna (demo mode, 1 device witharai)

Supabase connect kalata kalin site eka demo mode walin run wenawa:
bookings save wenne me browser eke witharai (localStorage). Design, form,
photos, admin panel test karanna witharak meka.

```bash
python3 -m http.server 8000
# browser eken: http://localhost:8000/          (customer form — QR eken enne meeta)
# admin panel : http://localhost:8000/admin/    (password: Legend2026!)
```

**QR eka print karanna kalin Supabase connect karanna.** Nebathnam customer
phone eken ena bookings shop eken penne nehe.

### Demo password change karanna (optional, demo test ekata witharak)

```bash
python3 -c "import hashlib; print(hashlib.sha256('YOUR_NEW_PASSWORD'.encode()).hexdigest())"
```

Ahala ena hash eka `js/config.js` eke `demoPasswordHash` walata danna.

---

## 2) Supabase free connect karanna (live, ~10 mins, rent nehe)

1. <https://supabase.com> walata gihin **GitHub account eken sign in** wenna.
2. **New project**: name `auto-legend`, region **Southeast Asia (Singapore)**
   thora ganna. Database password ekak generate karala save karaganna
   (meka admin login password eka newei).
3. Left menu **SQL Editor > New query**. `supabase/schema.sql` file eke
   thiyena okkoma paste karala **Run** karanna.
   (Bookings table, `vehicle-photos` bucket, security policies hadenawa.)
4. **Authentication > Users > Add user**: shop email ekai, strong password
   ekai danna, **Auto Confirm User** check karala create karanna.
   **ME email/password thamai admin panel login eka.**
5. **Project Settings > API**: `Project URL` ekai `anon public` key ekai
   copy karala `js/config.js` walata fill karanna:

   ```js
   supabaseUrl: "https://xxxxxxxx.supabase.co",
   supabaseAnonKey: "eyJ...",
   ```

6. Commit + push karanna (GitHub Pages eka auto update wenawa).
7. **Test**: phone eken site eka open karala test booking ekak (photo ekka)
   submit karanna. `/admin/` walata gihin hadapu email/password walin login
   wenna. Booking eka + photo eka penawanam, Call/WhatsApp buttons weda
   nam, status change karala balanna. **Ethakota witharak QR eka print
   karanna.**

> Supabase free project eka nikan thibbama auto-pause wenawa (kawadaka hari).
> E welawata supabase.com walin project eka resume kalama aaya weda karanawa.

---

## 3) GitHub Pages walata live karanna

- Repo eka **public** wenna ona (free account walin private repo Pages nehe).
- Settings > Pages > Branch `main` / root. (Me repo eke zaten gh CLI walin
  enable karala thiyanawa nam eka thamai.)
- Site URL: `https://autolegand-kadawatha.github.io/auto-legend-booking/`
- Admin URL (bookmark karaganna): `https://autolegand-kadawatha.github.io/auto-legend-booking/admin/`

QR card image eka: `assets/qr-booking-card.png` — invoice ekata print
karanna lagey design karala thiyanawa. Eka scan kalama site eka open wenawa.

---

## Files

| File | Mokakda |
|---|---|
| `index.html` | Customer booking form (QR target) |
| `admin/index.html` | Hidden admin panel |
| `js/config.js` | Supabase keys, shop phone/address, demo password hash |
| `js/api.js` | Data layer (Supabase / demo switch) |
| `js/app.js` | Public form: time slots, photo compress/preview, submit |
| `js/i18n.js` | Sinhala/English switch on the customer form (choice remembered per device) |
| `js/protect.js` | Screenshot/copy/print protection for the form + admin (browser-level) |
| `js/admin.js` | Admin: login, SL clock, list, statuses, call/WhatsApp |
| `css/style.css`, `css/admin.css` | AUTO LEGEND black/red styling |
| `supabase/schema.sql` | Database + storage + security setup |
| `assets/` | Shop logo, workshop photos, QR card |

## Customize karanna ona nam

- **Phone/address/hours**: `js/config.js` (shop section) + `index.html` footer.
- **Services list**: `index.html` eke checkboxes (4) section eka.
- **Time slots**: `js/app.js` fillSlots() — danata 9:00 AM–6:30 PM every 30 mins.
- **Admin email/password**: Supabase > Authentication > Users (live mode).

## Troubleshooting

- **Booking admin eke penne nehe**: demo mode da? Supabase keys `config.js`
  walata dalada? Phone eken submit kala nam demo data shop PC eke penne
  nehe — live mode walata Supabase connect karanna.
- **Photo upload fail**: `schema.sql` aaya run kalada? Bucket eka
  `vehicle-photos` kiyala hadilada? anon key eka hariyata copy kalada?
- **Admin login fail (live)**: Authentication > Users wala user eka
  "Auto Confirm" karalada? Email/password hariyata gahuwada?
- **"Session eka expire una"**: aaya login wenna. Normal deyak.

**Share button:** customer page (hero + success screen) and admin header have a
"Share on WhatsApp" button that opens WhatsApp directly to the shop
number (076 527 6052) with the booking-form link prefilled - no contact
picker. (A no-number wa.me link is what makes WhatsApp ask you to pick a
contact first, so every WhatsApp link in this site includes the number.)

**Screenshot protection:** copy/right-click outside form fields is blocked,
Ctrl+S/Ctrl+P and the PrintScreen key are intercepted, printing is disabled,
and the page blurs when the window/tab loses focus. This is best-effort
browser-level protection only — a phone hardware screenshot or an external
camera cannot be blocked by any website. Admins can also add/fix the
customer phone number directly on a booking card.

Status meanings: `New` (aluth booking) -> `Called` (shop eken call kala) ->
`Confirmed` (welawa confirm una) -> `Done` (weda iwara) / `Cancelled`.

## Work showcase (photo + details)

- The customer page shows a **Our Work** section (photo, title, details, WhatsApp share button). Customers need no password.
- Admin Only login → **Work showcase** box: add / edit / delete items (photo auto-compressed, max 12).
- Changes save on the device you edit from. To publish them for all customers, click **Export for publishing**, then replace `js/showcase-published.js` in the repo (the page loads it automatically; without it the defaults show). 
