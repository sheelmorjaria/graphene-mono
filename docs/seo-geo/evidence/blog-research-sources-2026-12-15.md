# Blog programme — verified primary sources (retrieved 15 Dec 2026)

Every claim in the 24 articles traces to one of these. Re-check before
republishing; app compatibility and prices drift.

## GrapheneOS official
- https://grapheneos.org/ — definition: "privacy and security focused mobile OS
  with Android app compatibility developed as a non-profit open source project",
  founded 2014, formerly CopperheadOS.
- https://grapheneos.org/usage — Banking apps ("some work with any
  configuration but most have extensive dependencies on Play services… for many
  it's enough to set up sandboxed Google Play in the same profile… apps are
  increasingly using attestation… GrapheneOS doesn't attempt to bypass the
  checks"; Native code debugging toggle under Exploit protection). Network and
  Sensors toggles are opt-in/opt-out and "fully compatible". Storage Scopes,
  Contact Scopes, Secure app spawning (per-profile identifiers).
- https://grapheneos.org/usage#multiple-users — user profiles; separate data
  and apps per profile; Owner profile required for some apps (banking).
- https://grapheneos.org/install/web — officially supported browsers: Chromium
  (not Ubuntu snap), Vanadium, Chrome, Edge, Brave (Shields off). Unlocking the
  bootloader and re-locking are part of the flow; "Disabling OEM unlocking",
  "Verifying installation", "Hardware-based attestation" sections.
- https://grapheneos.org/faq#device-lifetime — OEM minimum support end table.
- https://grapheneos.org/faq — Pixel 11 generation listed under "experimental
  support"; labelled "(experimental)" on /releases.

## Google official
- https://support.google.com/pixelphone/answer/4457705 — "seven years starting
  from when the device first became available on the Google Store in the US…
  seven years of OS and security updates, and may also include… Pixel Drops."
  Applies to Pixel 8 through Pixel 11 families (incl. 10a, 9a, 8a).
- https://developer.android.com/google/play/integrity/verdicts —
  `deviceRecognitionVerdict`: `MEETS_DEVICE_INTEGRITY` = "genuine and certified
  Android device… bootloader is locked and the loaded Android OS is a certified
  device manufacturer image". Empty = signs of attack / not certified.

## Auditor
- https://attestation.app/about — "uses hardware-based security features to
  validate the identity of a device, along with the authenticity and integrity
  of the operating system. It ensures the device is running a verified operating
  system with a locked bootloader… also detect[s] a downgrade to a previous
  operating system, patch, or app version."

## Community compatibility (reports, not verified policy)
- https://privsec.dev/posts/android/banking-applications-compatibility-with-grapheneos/
  — UK section, retrieved 15 Dec 2026 (49 entries). Listed as working (✓):
  Monzo, Starling, Nationwide, NatWest, Santander, first direct, Chase UK,
  TSB, TSB Business, Metro Bank, Kroo, Co-operative, Virgin Money, RBS, Ulster
  Bank NI, Tesco Bank, Coventry BS, Atom, Amex UK, and others. Owner-profile-only:
  Barclays, Barclaycard; HSBC UK (also dislikes a non-default keyboard).
  Struck through (reported NOT working): Lloyds, Halifax, Bank of Scotland,
  MBNA, Aqua, Vanquis, Mettle, Tide, AIB (NI). Conflicting: Zopa.
  Treat as community signals; verify per bank before relying on it.

## Sources added for Articles 19–24 (wording verified 15 Dec 2026)
- https://support.google.com/pixelphone/answer/15738128 — battery: "designed
  to keep at least 80% of its initial capacity" up to ~800 cycles (Pixel 3 to
  8 Pro and Fold) / ~1,000 cycles (Pixel 8a onward); cycle count in Settings >
  About phone > Battery information on Pixel 8a+; Battery health page only on
  Pixel 8a+ ("Pixel 6a, Pixel 7, Pixel 7 Pro, Pixel 7a, Pixel 8, and Pixel 8
  Pro don't indicate battery health status"); charge "in a cool place, about
  25℃"; Battery health assistance from 200 cycles (Pixel 6a+, default on 9a+).
  Readouts are Google's software — not asserted for GrapheneOS.
- https://support.google.com/pixelphone/answer/2819525 — Settings > Battery >
  Battery usage > View by apps; "keep battery optimization on"; "normal… to
  drain a little more than usual after a software update"; optimisation "may
  take up to a few weeks" after setup/factory reset.
- https://support.google.com/pixelphone/answer/7158570 — "Designed to comply
  with dust and water protection rating IP68… when each device leaves the
  factory, but the device isn't water or dust proof"; "Water resistance and
  dust resistance aren't permanent conditions and will diminish or be lost
  over time due to normal wear and tear, device repair, disassembly or damage."
- https://grapheneos.org/faq#preinstalled-devices — "We are currently not
  affiliated with or endorse any company selling devices with GrapheneOS";
  official recommendation is to install yourself; for preinstalled devices:
  avoid near-EOL, verify via verified boot key hash, factory reset from
  recovery before first use, set up Auditor attestation. Carrier note:
  "Devices sold in partnership with specific carriers may be locked by the
  carrier, which will prevent installing GrapheneOS… primarily an issue with US
  carriers". No Google Wallet section was found on the FAQ page.
- https://grapheneos.org/usage#sandboxed-google-play-configuration — "Re-routing
  location to the OS geolocation service will use more power than using the
  Google Play geolocation service… unless you enable our opt-in network location
  feature"; Wi-Fi/Bluetooth scanning for location disabled by default; battery
  optimisation exception recommended for Play services for push.
- https://grapheneos.org/features — "there's often a high performance, memory or
  compatibility cost to deploying them"; toggles offered "instead of forcing it
  on them"; fs-verity cache disable "very small negative impact on boot time
  (typically less than 1 second)"; no MTE overhead figure published; "Battery
  API always shows the battery as charging and at 100% capacity" (Vanadium).
- https://www.gov.uk/accepting-returns-and-giving-refunds — online buyers may
  cancel within 14 days of receiving goods even if not faulty; refund within 14
  days of return incl. standard delivery; faulty/not-as-described: refund,
  repair or replacement (repair/replace within 6 months unless seller proves
  otherwise; claims up to 6 years, 5 in Scotland). The page does NOT state a
  30-day right to reject — do not attribute that to it.
- https://support.google.com/chrome/answer/95464 — Incognito "doesn't make you
  invisible"; "Websites that you visit, including Google sites, your school,
  employer or Internet service provider may be able to observe your activity in
  Incognito"; "Sites may still be able to gather information about you even
  when you're not signed in".
- https://www.ncsc.gov.uk/collection/device-security-guidance/infrastructure/virtual-private-networks
  — "VPNs are encrypted network connections"; organisation-focused: "Individuals
  typically use VPNs for different reasons, and so are not covered in this
  guidance." No anonymity statement — do not attribute one to NCSC.
- https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices
  — "The best way to protect your organisation from viruses is to keep all your
  devices up to date"; "you don't need antivirus on your smartphone, provided
  that you only install 'official' apps"; "Only download apps from official
  stores or websites"; unsupported devices should be replaced; "It won't stop
  every threat, but it makes most attacks much harder."
- https://www.whatsapp.com/legal/privacy-policy-uk — "your personal messages and
  calls are end-to-end encrypted… No one else, not even WhatsApp, can read or
  listen to them"; collects usage info ("how you interact with others", "last
  seen"), logs, "hardware model, operating system information, battery level,
  signal strength, app version", IP address, estimated general location from IP.
  Messages stored on device, not servers; undelivered kept encrypted ≤30 days.
- https://support.google.com/wallet/answer/12200245 — Wallet "may not work in
  stores with phones that… Are rooted, run a custom ROM, or have modified
  factory software… Are untested and haven't been approved by Google… Have an
  unlocked bootloader"; "If your phone doesn't meet security requirements, you
  can't make contactless payments."
- Retailer facts used: site FAQ grades (Excellent/Good/Fair — already public on
  /faq); live 128GB prices on 15 Dec 2026 (Pixel 8 £254.99/£314.99/£399.99,
  Pixel 9 £334.99/£384.99/£464.99 for Fair/Good/Excellent); UK Royal Mail Special
  Delivery £20.45 as shown on /shipping that day. No numeric battery standard is
  published by the retailer — articles say so rather than inventing one.
  Note: /faq still lists "Pixel 6 Series" as sold, but the live catalogue has
  no Pixel 6 products (stale copy, flagged for update).

## Article 25 — Pixel 11 post-quantum cryptography (added 18 December 2026)

Brief: `25-pixel-11-post-quantum-cryptography.md` (owner, 16 Dec 2026; not
versioned — it lives outside the repo). Every factual claim was re-checked on
18 Dec 2026; where the brief differed from the source, the article follows the
source (list at the end).

- https://grapheneos.social/@GrapheneOS/117703302978934651 (30 Nov 2026) —
  "Pixel 11 switched to hybrid post-quantum cryptography for signing SoC and
  secure element firmware. They use ECDSA P-384 and SLH-DSA-128s. However, the
  Pixel 11 uses pure ML-DSA-65 for signing the OS for verified boot rather than
  hybrid PQC. They could rotate the OS key though."
- https://blog.google/security/post-quantum-security-on-android (10 Dec 2026,
  Eric Lynch and Max Bires) — "Google Tensor G6 and Titan M3 in the Pixel 11
  are among the very first mobile chipsets to support NIST-standardized
  post-quantum secure boot, starting in ROM"; "silicon and boot ROMs require
  multi-year architectural bets made years in advance"; "accelerated our
  migration timeline to 2029"; Android 17 delivered "NIST ML-DSA in Android
  Verified Boot, hardware-backed ML-DSA keys in Android Keystore" and "a
  hybrid signing scheme in Google Play App Signing" (classical + ML-DSA,
  default for new apps, key rotation for existing ones). The post names neither
  SLH-DSA nor a parameter set — those come from GrapheneOS's post.
- GrapheneOS on X/Mastodon, 4–5 Dec 2026 (via AndroidHeadlines, 4 Dec 2026 —
  secondary; the original post text was not retrievable) — "several of its
  online services already use hybrid post-quantum cryptography"; "plan to add
  Android 17's hybrid APK signing to all of their standalone app releases";
  "Android 17 QPR2 added support for ML-DSA verified boot, and the Pixel 11
  includes the hardware needed to run it"; "GrapheneOS plans to turn on that
  post-quantum verified boot protection as part of its upcoming Pixel 11
  launch"; older Pixels use P-384 for firmware verification and RSA-4096 for
  the OS.
- https://grapheneos.org/releases — all four Pixel 11 devices labelled
  "(experimental)"; release 2026121000 "add experimental support for the Pixel
  11, Pixel 11 Pro, Pixel 11 Pro XL and Pixel 11 Pro Fold"; latest 2026121600.
  No date is given for leaving experimental status.
- https://grapheneos.org/faq#device-lifetime — Pixel 11, 11 Pro, 11 Pro XL and
  11 Pro Fold: OEM minimum support end August 2033, 7 years; Pixel 10, 10 Pro,
  10 Pro XL: August 2032; 10 Pro Fold: October 2032; 10a: March 2033. "8th
  generation and later Pixels provide a minimum guarantee of 7 years of support
  from launch."
- https://source.android.com/docs/security/features/apksigning/v3-2 — APK
  Signature Scheme v3.2 (hybrid classical + ML-DSA).
- Memory tagging (press: Privacy Guides 12 Nov 2026, Notebookcheck, r/GrapheneOS)
  — the Pixel 11 launched without usable MTE firmware support; Android 17 QPR2
  (December 2026) added it; GrapheneOS's first experimental builds followed on
  10 Dec 2026.
- Catalogue (live API, 18 Dec 2026): Pixel 11 from £594.99; Pixel 10 from
  £394.99; Pixel 10a £339.99.

Brief claims corrected in the article:
- "longest runway, to August 2036" and Pixel 10 "supported to August 2035" /
  "roughly a decade" → August 2033 / August 2032 (7-year guarantees).
- "Our shop prices from £584.99" → £594.99 (live price, 18 Dec).
- "full production support expected during 2027" → GrapheneOS has said no such
  thing; the article says no date has been given.
- "ML-DSA-65 verified boot, with the project's public key written to the secure
  element" → sources say only that the boot chain supports ML-DSA verified boot
  for alternative operating systems and that GrapheneOS plans to enable it; the
  article names no parameter set for GrapheneOS's own key.
- "A detailed GrapheneOS post from November 2026" → a series of Mastodon/X posts
  on 30 Nov 2026; linked directly.
- Related links `/blog/pixel-8-vs-pixel-9-vs-pixel-10` and
  `/blog/pixel-update-timelines` do not exist; the article links
  `/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos` and
  `/blog/pixel-security-update-support-dates`.
- Date: the brief said 2026-12-16; the article is dated 2026-12-18 (research
  date). Author and reviewer follow the owner's standing decision (Dennis Opaco).
