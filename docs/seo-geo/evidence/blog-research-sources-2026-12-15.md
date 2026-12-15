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
