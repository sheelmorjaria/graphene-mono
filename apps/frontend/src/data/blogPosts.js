// Static blog registry. Posts are React components — the blog is content
// marketing, not a CMS, so there is deliberately no backend: everything here
// prerenders to static HTML for crawlers (see utils/prerenderRoutes.js).
//
// To publish a new post:
//   1. Create src/components/blog/<Name>Post.jsx exporting the article body.
//   2. Add an entry below, newest first.
import WhyChooseGrapheneOSPost from '../components/blog/WhyChooseGrapheneOSPost';
import DuressPINPost from '../components/blog/DuressPINPost';
import WhatIsGrapheneOSPost from '../components/blog/WhatIsGrapheneOSPost';
import BestGrapheneOSPhones2027Post from '../components/blog/BestGrapheneOSPhones2027Post';
import GrapheneOSVsAndroidPost from '../components/blog/GrapheneOSVsAndroidPost';
import GrapheneOSVsIphonePrivacyPost from '../components/blog/GrapheneOSVsIphonePrivacyPost';
import GrapheneOSUkBankingAppsPost from '../components/blog/GrapheneOSUkBankingAppsPost';
import WhatsappOnGrapheneOSPost from '../components/blog/WhatsappOnGrapheneOSPost';
import BestPrivacyPhonesUnder400Post from '../components/blog/BestPrivacyPhonesUnder400Post';
import Pixel8Vs9Vs10Post from '../components/blog/Pixel8Vs9Vs10Post';
import VerifyPreinstalledGrapheneOSPhonePost from '../components/blog/VerifyPreinstalledGrapheneOSPhonePost';
import GrapheneOSDiyVsProfessionalInstallationPost from '../components/blog/GrapheneOSDiyVsProfessionalInstallationPost';
import IsADegoogledPhoneRightForYouPost from '../components/blog/IsADegoogledPhoneRightForYouPost';
import GoogleMapsOnGrapheneOSPost from '../components/blog/GoogleMapsOnGrapheneOSPost';
import SwitchingFromIphoneToGrapheneOSPost from '../components/blog/SwitchingFromIphoneToGrapheneOSPost';
import SwitchingFromSamsungToGrapheneOSPost from '../components/blog/SwitchingFromSamsungToGrapheneOSPost';
import GrapheneOSUserProfilesPost from '../components/blog/GrapheneOSUserProfilesPost';
import GrapheneOSAppPermissionsPost from '../components/blog/GrapheneOSAppPermissionsPost';
import SecureSmartphonesSmallBusinessUkPost from '../components/blog/SecureSmartphonesSmallBusinessUkPost';
import MobilePrivacyForBusinessProfessionalsPost from '../components/blog/MobilePrivacyForBusinessProfessionalsPost';
import PrivacyPhoneBuyingChecklistPost from '../components/blog/PrivacyPhoneBuyingChecklistPost';
import GrapheneOSFaqForBuyersPost from '../components/blog/GrapheneOSFaqForBuyersPost';
import MobilePhoneSecurityMythsPost from '../components/blog/MobilePhoneSecurityMythsPost';
import GrapheneOSBatteryLifePerformancePost from '../components/blog/GrapheneOSBatteryLifePerformancePost';
import BuyingRefurbishedPrivacyPhonesPost from '../components/blog/BuyingRefurbishedPrivacyPhonesPost';
import PixelSecurityUpdateSupportDatesPost from '../components/blog/PixelSecurityUpdateSupportDatesPost';
import Pixel11PostQuantumCryptographyPost from '../components/blog/Pixel11PostQuantumCryptographyPost';

export const blogPosts = [
  {
    slug: 'pixel-11-post-quantum-cryptography',
    title: 'Pixel 11 Post-Quantum Cryptography: How It Compares to the Pixel 10',
    description: 'Pixel 11 post-quantum cryptography explained — hybrid firmware signing, ML-DSA verified boot, and how the trust chain compares to the Pixel 10.',
    keywords: ['pixel 11 post-quantum cryptography', 'pixel 11 vs pixel 10', 'post-quantum verified boot', 'ml-dsa pixel 11'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-18',
    dateModified: '2026-12-18',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; signing choices checked against GrapheneOS\'s post of 30 November 2026 and Google\'s Security Blog post of 10 December 2026',
    factsCheckedAgainst: 'GrapheneOS device-lifetime table and releases page, Google Security Blog, Android APK Signature Scheme v3.2 documentation and the live catalogue as published 18 December 2026; catalogue prices observed that day',
    sources: [
      { href: 'https://grapheneos.social/@GrapheneOS/117703302978934651', label: 'GrapheneOS on the Pixel 11 signing choices (30 November 2026)' },
      { href: 'https://blog.google/security/post-quantum-security-on-android', label: 'Google Security Blog: post-quantum security on Android (10 December 2026)' },
      { href: 'https://grapheneos.org/releases', label: 'GrapheneOS releases: Pixel 11 experimental support' },
      { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS device-lifetime table' },
      { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
    ],
    component: Pixel11PostQuantumCryptographyPost
  },
  {
    slug: 'privacy-phone-buying-checklist',
    title: 'What to Look for When Buying a Privacy Phone in the UK',
    description: 'Use this UK privacy phone buying checklist to compare security support, app compatibility, verification, condition, warranties and total cost.',
    keywords: ['privacy phone buying guide', 'buy privacy phone UK', 'secure phone checklist', 'GrapheneOS buying checklist'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; device and verification statements from the GrapheneOS FAQ, update windows from Google\'s policy, consumer rights summarised from GOV.UK. No scored rating is given; the worksheet is pass/fail by design.',
    factsCheckedAgainst: 'GrapheneOS FAQ and installer, Google Pixel update policy, GOV.UK returns guidance, catalogue; as published 15 December 2026. Device status reviewed monthly; terms quarterly.',
    sources: [{ href: 'https://grapheneos.org/faq', label: 'GrapheneOS recommended devices and third-party seller guidance' }, { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google Pixel updates' }, { href: 'https://grapheneos.org/install/web', label: 'Official installer and verified boot key hashes' }, { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK refunds and returns' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }],
    component: PrivacyPhoneBuyingChecklistPost
  },
  {
    slug: 'grapheneos-faq-for-buyers',
    title: 'GrapheneOS FAQ: 15 Common Questions Answered for UK Buyers',
    description: 'Answers to common UK GrapheneOS questions, including supported phones, WhatsApp, banking, Google Play, updates and buying advice.',
    keywords: ['GrapheneOS FAQ', 'GrapheneOS questions', 'buying GrapheneOS UK', 'GrapheneOS contactless payment'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; device status from the GrapheneOS FAQ, contactless limitation from Google\'s Wallet guidance and Play Integrity documentation.',
    factsCheckedAgainst: 'GrapheneOS FAQ, usage guide and installer, Google Wallet help, Play Integrity verdicts; as published 15 December 2026. Device lists and app answers reviewed monthly.',
    sources: [{ href: 'https://grapheneos.org/faq', label: 'GrapheneOS official FAQ' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }, { href: 'https://grapheneos.org/install/web', label: 'GrapheneOS official installer' }, { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet guidance' }, { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Play Integrity verdicts' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }, { href: 'https://graphene-security.com/flash-service', label: 'Graphene Security flashing service' }],
    component: GrapheneOSFaqForBuyersPost
  },
  {
    slug: 'mobile-phone-security-myths',
    title: '10 Mobile Phone Security Myths: What Really Protects Your Data?',
    description: 'Separate smartphone security facts from myths about VPNs, encryption, updates, refurbished phones and GrapheneOS.',
    keywords: ['mobile phone security myths', 'mobile privacy myths', 'smartphone security tips', 'VPN anonymity myth'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; every myth answered with a quoted primary source (NCSC, Google, WhatsApp, GrapheneOS, Android developer documentation). No breach stories or scare statistics are used.',
    factsCheckedAgainst: 'NCSC device-protection and VPN guidance, Chrome Incognito help, WhatsApp UK privacy policy, GrapheneOS features, usage and FAQ, Play Integrity verdicts documentation; as published 15 December 2026. Review quarterly and after any policy change by a cited provider.',
    sources: [{ href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices', label: 'NCSC device protection guidance' }, { href: 'https://www.ncsc.gov.uk/collection/device-security-guidance/infrastructure/virtual-private-networks', label: 'NCSC VPN guidance (organisations)' }, { href: 'https://support.google.com/chrome/answer/95464?hl=en-GB', label: 'Chrome Incognito guidance' }, { href: 'https://www.whatsapp.com/legal/privacy-policy-uk', label: 'WhatsApp UK privacy policy' }, { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Play Integrity verdicts' }, { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' }],
    component: MobilePhoneSecurityMythsPost
  },
  {
    slug: 'grapheneos-battery-life-performance',
    title: 'GrapheneOS Battery Life and Performance: What to Expect',
    description: 'Understand GrapheneOS battery life and performance, including background apps, battery condition and how to compare devices fairly.',
    keywords: ['GrapheneOS battery life', 'GrapheneOS performance', 'battery drain sandboxed Google Play', 'GrapheneOS location power use'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Dennis Opaco; GrapheneOS statements quoted from its features and usage pages; practical guidance from Google\'s battery pages.',
    factsCheckedAgainst: 'GrapheneOS features and usage guide, Google Pixel battery guidance and battery usage help; as published 15 December 2026.',
    sources: [{ href: 'https://grapheneos.org/features', label: 'GrapheneOS features and mitigations' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: location and sandboxed Play' }, { href: 'https://support.google.com/pixelphone/answer/15738128?hl=en', label: 'Google Pixel battery guidance' }, { href: 'https://support.google.com/pixelphone/answer/2819525', label: 'Google Pixel battery usage help' }],
    component: GrapheneOSBatteryLifePerformancePost
  },
  {
    slug: 'buying-refurbished-privacy-phones',
    title: 'Buying a Refurbished GrapheneOS Phone: UK Buyer’s Checklist',
    description: 'A UK checklist for buying a refurbished GrapheneOS phone, covering battery health, handset condition, security updates and verification.',
    keywords: ['refurbished GrapheneOS phone', 'refurbished privacy phones UK', 'used Pixel security', 'refurbished Pixel battery health'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Dennis Opaco; Google battery and durability wording quoted from its published pages; consumer-rights summary taken from GOV.UK. Retailer policy wording has not been legally reviewed; the article links to, rather than restates, our terms.',
    factsCheckedAgainst: 'Google Pixel battery guidance and technical specifications, GrapheneOS FAQ (preinstalled devices), GOV.UK returns guidance; catalogue prices and UK delivery rate as published 15 December 2026. Review prices before each republication and terms quarterly.',
    sources: [{ href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel technical specifications and durability notes' }, { href: 'https://support.google.com/pixelphone/answer/15738128?hl=en', label: 'Google Pixel battery guidance' }, { href: 'https://grapheneos.org/faq#preinstalled-devices', label: 'GrapheneOS FAQ: third-party purchase guidance' }, { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK returns and refunds law' }],
    component: BuyingRefurbishedPrivacyPhonesPost
  },
  {
    slug: 'pixel-security-update-support-dates',
    title: 'How Long Will Your Google Pixel Receive Security Updates?',
    description: 'Pixel security update end dates for every model, from the Pixel 6 to the Pixel 11 series, with GrapheneOS support status and how to check your own phone.',
    keywords: ['Pixel security updates', 'GrapheneOS support dates', 'Pixel update end date', 'how long Pixel gets updates'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; dates verified against the GrapheneOS device-lifetime table and Google\'s update policy on the research date',
    factsCheckedAgainst: 'GrapheneOS FAQ device-lifetime table and Google Pixel update policy as published 15 December 2026; catalogue prices on that date. Review monthly and after any device announcement.',
    sources: [{ href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google official support policy' }, { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS OEM lifecycle table' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }],
    component: PixelSecurityUpdateSupportDatesPost
  },
  {
    slug: 'grapheneos-user-profiles',
    title: 'GrapheneOS User Profiles Explained: Separate Work and Personal Apps',
    description: 'Learn how GrapheneOS user profiles separate app data, manage Google Play, handle notifications and help organise work and personal apps.',
    keywords: ['GrapheneOS user profiles', 'GrapheneOS separate Google profile', 'work and personal profiles', 'GrapheneOS End session'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; profile facts quoted from grapheneos.org/features',
    factsCheckedAgainst: 'GrapheneOS features page (Improved user profiles, More user profiles, End session, Disabling app installation) and usage guide, as published 15 December 2026. No screenshots were captured.',
    sources: [{ href: 'https://grapheneos.org/features', label: 'GrapheneOS features: improved user profiles' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage and sandboxed Play' }, { href: 'https://source.android.com/docs/security/app-sandbox', label: 'Android application sandbox' }],
    component: GrapheneOSUserProfilesPost
  },
  {
    slug: 'grapheneos-app-permissions',
    title: 'GrapheneOS App Permissions Explained: Network, Sensors and Scopes',
    description: 'Understand GrapheneOS permissions, including network and sensor toggles, Contact Scopes and Storage Scopes, with practical examples.',
    keywords: ['GrapheneOS app permissions', 'GrapheneOS network permission', 'Storage Scopes', 'Contact Scopes'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; permission facts quoted from grapheneos.org/features and /usage; Android baseline from Google and AOSP documentation',
    factsCheckedAgainst: 'GrapheneOS features (Network permission toggle, Sensors permission toggle, Storage Scopes, Contact Scopes) and usage guide, Android permissions help, AOSP app-sandbox documentation; as published 15 December 2026. No apps were tested by us.',
    sources: [{ href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android permission management' }, { href: 'https://grapheneos.org/features', label: 'GrapheneOS features and added permissions' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: Storage and Contact Scopes' }],
    component: GrapheneOSAppPermissionsPost
  },
  {
    slug: 'secure-smartphones-small-business-uk',
    title: 'Secure Smartphones for UK Small Businesses: What to Look For',
    description: 'Learn how UK small businesses can choose secure smartphones, assess GrapheneOS compatibility and build a practical mobile security policy.',
    keywords: ['secure smartphones small business UK', 'business phone security', 'privacy phones for companies', 'GrapheneOS business'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Dennis Opaco; NCSC and ICO guidance quoted from their published pages. No customer cases are described and no managed service is offered.',
    factsCheckedAgainst: 'NCSC small-organisations guide and device-protection guidance, ICO security guidance, GrapheneOS usage; as published 15 December 2026. No pilot was conducted by us.',
    sources: [{ href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security', label: 'NCSC small organisations guide' }, { href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices', label: 'NCSC device protection' }, { href: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/', label: 'ICO security guidance' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }],
    component: SecureSmartphonesSmallBusinessUkPost
  },
  {
    slug: 'mobile-privacy-for-business-professionals',
    title: 'Mobile Privacy for Business Professionals: A Practical UK Guide',
    description: 'Practical mobile privacy advice for UK professionals, including confidential data, app permissions, secure accounts and device lifecycle.',
    keywords: ['mobile privacy for business professionals', 'secure phone for executives', 'mobile data protection', 'BYOD GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; NCSC and ICO guidance quoted from their published pages. The day-in-the-life is illustrative, not a customer case; sector-specific claims have not been reviewed by a sector-qualified reviewer.',
    factsCheckedAgainst: 'NCSC small-organisations guide, ICO security guidance, Android permissions documentation, GrapheneOS usage; as published 15 December 2026',
    sources: [{ href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security', label: 'NCSC small organisations guide' }, { href: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/', label: 'ICO security and BYOD resources' }, { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android permissions' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }],
    component: MobilePrivacyForBusinessProfessionalsPost
  },
  {
    slug: 'grapheneos-diy-vs-professional-installation',
    title: 'Install GrapheneOS Yourself or Pay for Professional Setup?',
    description: 'Compare free DIY GrapheneOS installation with a professional UK flashing service, including cost, compatibility, backup and verification.',
    keywords: ['GrapheneOS installation service UK', 'install GrapheneOS yourself', 'GrapheneOS flashing service', 'DIY vs professional GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; installer facts from grapheneos.org, service terms from the live flashing-service page',
    factsCheckedAgainst: 'grapheneos.org/install/web and /install/cli, GrapheneOS FAQ, and graphene-security.com/flash-service as published 15 December 2026',
    sources: [{ href: 'https://grapheneos.org/install/web', label: 'Official web installer' }, { href: 'https://grapheneos.org/install/cli', label: 'Official CLI installer' }, { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' }, { href: 'https://graphene-security.com/flash-service', label: 'Graphene Security flashing service' }, { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK: accepting returns and giving refunds' }],
    component: GrapheneOSDiyVsProfessionalInstallationPost
  },
  {
    slug: 'is-a-degoogled-phone-right-for-you',
    title: 'Is a De-Googled Phone Right for You? Benefits and Trade-Offs',
    description: 'Discover what a de-Googled phone means, how it affects everyday apps and whether switching to GrapheneOS is right for you.',
    keywords: ['degoogled phone UK', 'phone without Google', 'alternatives to Google Android', 'de-Googled Android'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; claims cross-checked against the GrapheneOS features, usage and FAQ pages',
    factsCheckedAgainst: 'GrapheneOS features, usage (sandboxed Play, Android Auto) and FAQ (cellular and network privacy); Google Wallet support page; as published 15 December 2026',
    sources: [{ href: 'https://grapheneos.org/features', label: 'GrapheneOS features' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage and optional Play' }, { href: 'https://grapheneos.org/faq#cellular-network-privacy', label: 'GrapheneOS FAQ on cellular and network privacy' }, { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet documentation' }],
    component: IsADegoogledPhoneRightForYouPost
  },
  {
    slug: 'google-maps-on-grapheneos',
    title: 'Can You Use Google Maps on GrapheneOS? Navigation Explained',
    description: 'Learn how Google Maps and offline navigation work on GrapheneOS, plus privacy settings and Android Auto considerations.',
    keywords: ['Google Maps GrapheneOS', 'GrapheneOS navigation', 'offline maps', 'Android Auto GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 4,
    reviewedBy: 'Dennis Opaco; Android Auto and permission facts from grapheneos.org; Maps features from Google support pages. Not tested by us.',
    factsCheckedAgainst: 'GrapheneOS usage page, Google Maps offline/privacy/Timeline support pages, Android permissions documentation; as published 15 December 2026',
    sources: [{ href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: sandboxed Play, location and Android Auto' }, { href: 'https://support.google.com/maps/answer/6291838/', label: 'Google offline maps' }, { href: 'https://support.google.com/maps/answer/10400210?hl=en-GB', label: 'Google Maps privacy controls' }, { href: 'https://support.google.com/maps/answer/6258979', label: 'Google Maps Timeline' }],
    component: GoogleMapsOnGrapheneOSPost
  },
  {
    slug: 'switching-from-iphone-to-grapheneos',
    title: 'Switching from iPhone to GrapheneOS: UK Migration Checklist',
    description: 'A practical checklist for switching from iPhone to GrapheneOS, covering data, contacts, WhatsApp, banking, iMessage and account access.',
    keywords: ['switch from iPhone to GrapheneOS', 'iPhone to GrapheneOS migration', 'transfer iPhone contacts', 'iPhone to Pixel switch'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 8,
    reviewedBy: 'Dennis Opaco; Apple and Google procedures quoted from their support pages; GrapheneOS steps from the official installer documentation',
    factsCheckedAgainst: 'Apple Support (iMessage deregistration, iCloud Photos transfer), Android Help (iPhone-to-Android transfer, WhatsApp transfer), grapheneos.org/install/web; as published 15 December 2026. No migration was performed by us.',
    sources: [{ href: 'https://support.apple.com/en-gb/102455', label: 'Apple: deregister iMessage' }, { href: 'https://support.apple.com/en-gb/118257', label: 'Apple: transfer a copy of your iCloud Photos' }, { href: 'https://support.google.com/android/answer/13626960', label: 'Google: copy apps and data from an iPhone' }, { href: 'https://support.google.com/android/answer/14669513', label: 'Google: transfer WhatsApp data to a new Android' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }],
    component: SwitchingFromIphoneToGrapheneOSPost
  },
  {
    slug: 'switching-from-samsung-to-grapheneos',
    title: 'Switching from Samsung to GrapheneOS: A Step-by-Step Checklist',
    description: 'Learn how to move from a Samsung Galaxy phone to GrapheneOS, including files, contacts, apps, banking and Samsung-specific features.',
    keywords: ['Samsung to GrapheneOS', 'switch Samsung to Pixel', 'GrapheneOS Samsung compatibility', 'Galaxy to Pixel migration'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; Samsung and Google transfer guidance quoted from their support pages; GrapheneOS device support from the FAQ',
    factsCheckedAgainst: 'Samsung UK Smart Switch guidance, Android Help transfer guidance, grapheneos.org/faq and usage; as published 15 December 2026. No migration was performed by us.',
    sources: [{ href: 'https://www.samsung.com/uk/support/mobile-devices/how-do-i-switch-my-android-device/', label: 'Samsung Smart Switch guidance' }, { href: 'https://support.google.com/android/answer/13761358?hl=en-GB', label: 'Android transfer guidance' }, { href: 'https://grapheneos.org/faq', label: 'GrapheneOS supported devices' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }],
    component: SwitchingFromSamsungToGrapheneOSPost
  },
  {
    slug: 'grapheneos-uk-banking-apps',
    title: 'Do UK Banking Apps Work on GrapheneOS? Compatibility Guide',
    description: 'Check UK banking app compatibility on GrapheneOS, including sandboxed Google Play, app restrictions and contactless payments.',
    keywords: ['GrapheneOS UK banking apps', 'Monzo GrapheneOS', 'Barclays GrapheneOS', 'banking app alternatives', 'Play Integrity GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 9,
    reviewedBy: 'Dennis Opaco; PrivSec UK section retrieved and transcribed on the research date; GrapheneOS usage guidance quoted from grapheneos.org',
    factsCheckedAgainst: 'PrivSec community list (UK section), GrapheneOS usage page and Android Play Integrity documentation as published 15 December 2026. App versions vary.',
    sources: [{ href: 'https://grapheneos.org/usage#banking-apps', label: 'GrapheneOS usage: banking apps' }, { href: 'https://privsec.dev/posts/android/banking-applications-compatibility-with-grapheneos/', label: 'PrivSec international app reports (community-maintained)' }, { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Android Play Integrity verdicts' }, { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet troubleshooting' }],
    component: GrapheneOSUkBankingAppsPost
  },
  {
    slug: 'whatsapp-on-grapheneos',
    title: 'Does WhatsApp Work on GrapheneOS? Setup and Privacy Guide',
    description: 'Find out how WhatsApp works on GrapheneOS, including installation, permissions, notifications, chat transfers and privacy.',
    keywords: ['WhatsApp GrapheneOS', 'WhatsApp without Google Play', 'WhatsApp transfer privacy', 'WhatsApp notifications GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 5,
    reviewedBy: 'Dennis Opaco; claims taken from WhatsApp\'s own download and privacy pages and GrapheneOS documentation. No hands-on testing performed.',
    factsCheckedAgainst: 'WhatsApp download and UK privacy policy pages, GrapheneOS usage guide, as published 15 December 2026. App version varies.',
    sources: [{ href: 'https://www.whatsapp.com/download/android', label: 'Official WhatsApp Android app' }, { href: 'https://www.whatsapp.com/legal/privacy-policy-uk', label: 'WhatsApp UK privacy policy' }, { href: 'https://www.whatsapp.com/download/mobile', label: 'WhatsApp download and encryption description' }, { href: 'https://support.google.com/android/answer/14669513', label: 'Google: copy apps and data when switching to Android' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }],
    component: WhatsappOnGrapheneOSPost
  },
  {
    slug: 'best-privacy-phones-under-400',
    title: 'Best Privacy Phones Under £400 in the UK: GrapheneOS Picks',
    description: 'Compare affordable UK GrapheneOS phones under £400, including delivered cost, remaining security updates and refurbished buying tips.',
    keywords: ['best privacy phones under £400', 'affordable GrapheneOS phone', 'cheap privacy phone UK', 'GrapheneOS under £400'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; prices checked against the live catalogue on the research date',
    factsCheckedAgainst: 'Catalogue prices, grades and stock observed 15 December 2026; Google Pixel update policy and GrapheneOS device-lifetime table as published on that date',
    sources: [{ href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }, { href: 'https://graphene-security.com/shipping', label: 'UK delivery' }, { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Pixel specifications' }, { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS device lifecycle' }],
    component: BestPrivacyPhonesUnder400Post
  },
  {
    slug: 'pixel-8-vs-pixel-9-vs-pixel-10-grapheneos',
    title: 'Pixel 8 vs Pixel 9 vs Pixel 10 for GrapheneOS: Which to Buy?',
    description: 'Compare Pixel 8, 9 and 10 with GrapheneOS by price, hardware, security updates and which model offers the best value.',
    keywords: ['Pixel 8 vs Pixel 9 vs Pixel 10 GrapheneOS', 'best Pixel generation for privacy', 'Pixel 10 GrapheneOS', 'Pixel 9 GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Dennis Opaco; support dates from the GrapheneOS device-lifetime table, prices from the live catalogue',
    factsCheckedAgainst: 'Catalogue prices observed 15 December 2026; Google Pixel specification and update-policy pages and the GrapheneOS device-lifetime table as published on that date. No devices were benchmarked.',
    sources: [{ href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel hardware specs' }, { href: 'https://store.google.com/gb/product/pixel_10_specs?hl=en-GB', label: 'Google Pixel 10 specs' }, { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google update policy' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }],
    component: Pixel8Vs9Vs10Post
  },
  {
    slug: 'verify-preinstalled-grapheneos-phone',
    title: 'How to Verify a Preinstalled GrapheneOS Phone Safely',
    description: 'Learn how to check that a preinstalled GrapheneOS phone is genuine, using official verification guidance and hardware attestation.',
    keywords: ['verify GrapheneOS installation', 'GrapheneOS verified boot', 'GrapheneOS Auditor', 'verify preinstalled GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; procedure cross-checked against the official GrapheneOS installer documentation and attestation.app',
    factsCheckedAgainst: 'grapheneos.org/install/web, grapheneos.org/faq, attestation.app/about and attestation.app/tutorial as published 15 December 2026',
    sources: [{ href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ (third-party preinstalled devices, supported devices)' }, { href: 'https://grapheneos.org/install/web', label: 'Official web installer: post-installation verification' }, { href: 'https://attestation.app/about', label: 'Auditor app explanation' }, { href: 'https://attestation.app/tutorial', label: 'Auditor tutorial' }],
    component: VerifyPreinstalledGrapheneOSPhonePost
  },
  {
    slug: 'best-grapheneos-phones-2027',
    title: 'Best GrapheneOS Phones to Buy in 2027: UK Buying Guide',
    description: 'Compare supported GrapheneOS phones in 2027 by UK price, security update lifetime, condition and everyday needs, from an independent UK retailer.',
    keywords: ['best GrapheneOS phone 2027', 'best privacy phone UK', 'best Pixel for GrapheneOS', 'GrapheneOS buying guide'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 8,
    reviewedBy: 'Dennis Opaco; prices checked against the live catalogue on the research date',
    factsCheckedAgainst: 'Catalogue prices and stock observed 15 December 2026; GrapheneOS device-lifetime table and Google Pixel update policy as published on that date',
    sources: [{ href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ: recommended devices and lifecycle' }, { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel hardware specifications' }, { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google Pixel update policy' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }],
    component: BestGrapheneOSPhones2027Post
  },
  {
    slug: 'grapheneos-vs-android',
    title: 'GrapheneOS vs Android: Privacy, Security and App Compatibility',
    description: 'Compare GrapheneOS with stock Android on the same Pixel, including privacy settings, security hardening, sandboxed Google Play and app compatibility.',
    keywords: ['GrapheneOS vs Android', 'GrapheneOS vs stock Pixel', 'GrapheneOS advantages', 'GrapheneOS privacy controls'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Dennis Opaco; technical claims cross-checked against grapheneos.org and source.android.com',
    factsCheckedAgainst: 'GrapheneOS usage guide and features pages; Android Open Source Project documentation; as published 15 December 2026',
    sources: [{ href: 'https://source.android.com/docs/security/app-sandbox', label: 'AOSP: Application sandbox' }, { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android app permissions' }, { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' }, { href: 'https://grapheneos.org/usage#sandboxed-google-play-installation', label: 'GrapheneOS usage: sandboxed Google Play' }, { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet support' }],
    component: GrapheneOSVsAndroidPost
  },
  {
    slug: 'grapheneos-vs-iphone-privacy',
    title: 'GrapheneOS vs iPhone Privacy: Which Is Right for You?',
    description: 'Explore iPhone and GrapheneOS privacy strengths, security protections, app limitations and the practical trade-offs of switching between them.',
    keywords: ['GrapheneOS vs iPhone privacy', 'GrapheneOS vs iOS security', 'privacy smartphone', 'iPhone vs GrapheneOS'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; Apple claims quoted from Apple Support, GrapheneOS claims from grapheneos.org',
    factsCheckedAgainst: 'Apple Platform Security, App Tracking Transparency and Lockdown Mode support pages as published 15 December 2026; GrapheneOS features and usage pages',
    sources: [{ href: 'https://support.apple.com/guide/security/welcome/web', label: 'Apple Platform Security' }, { href: 'https://support.apple.com/en-gb/102420', label: 'App Tracking Transparency' }, { href: 'https://support.apple.com/en-gb/105120', label: 'Lockdown Mode' }, { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' }],
    component: GrapheneOSVsIphonePrivacyPost
  },
  {
    slug: 'what-is-grapheneos',
    title: 'What Is GrapheneOS? A Beginner\'s Guide to Privacy Phones',
    description:
      'Learn what GrapheneOS is, how it improves mobile privacy, which phones it supports and what to know before switching ' +
      'to a de-Googled Android phone.',
    keywords: ['what is GrapheneOS', 'GrapheneOS explained', 'privacy phone', 'de-Googled Android', 'GrapheneOS beginner guide'],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Dennis Opaco; technical claims cross-checked against grapheneos.org',
    factsCheckedAgainst: 'GrapheneOS documentation as published on grapheneos.org, 15 December 2026',
    sources: [
      { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' },
      { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' },
      { href: 'https://source.android.com/docs/security/app-sandbox', label: 'AOSP: Application sandbox' },
      { href: 'https://grapheneos.org/install/web', label: 'GrapheneOS official web installer' }
    ],
    component: WhatIsGrapheneOSPost
  },
  {
    slug: 'duress-pin-grapheneos',
    title: 'The Ultimate Privacy Failsafe: How to Set Up a Duress PIN on GrapheneOS',
    description:
      'If you are ever forced to unlock your phone, a GrapheneOS Duress PIN wipes the device the instant it is entered. What duress codes are, who needs one, and how to configure it safely.',
    keywords: [
      'GrapheneOS duress PIN',
      'duress password',
      'wipe phone under duress',
      'GrapheneOS security features',
      'rubber-hose cryptanalysis',
      'coercion protection',
      'GrapheneOS factory reset wipe'
    ],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-10-01',
    dateModified: '2026-12-16',
    readingTime: 5,
    reviewedBy: 'Dennis Opaco',
    factsCheckedAgainst: 'GrapheneOS features page (Duress PIN section) as published 16 December 2026. The setup steps were rewritten on that date to match the current menu path, the requirement for both a PIN and a password, and the eSIM wipe.',
    sources: [{ href: 'https://grapheneos.org/features#duress-pin', label: 'GrapheneOS features: Duress PIN' }, { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' }],
    component: DuressPINPost
  },
  {
    slug: 'why-choose-grapheneos',
    title: 'Why Choose GrapheneOS? Reclaiming Your Mobile Privacy and Security',
    description:
      'A plain-English guide to GrapheneOS: no Google telemetry by default, hardened memory allocation, verified boot with a re-locked bootloader, Sandboxed Google Play and Storage Scopes.',
    keywords: [
      'GrapheneOS',
      'privacy phone',
      'degoogled phone',
      'secure smartphone',
      'Sandboxed Google Play',
      'Storage Scopes',
      'GrapheneOS banking apps',
      'privacy app alternatives'
    ],
    author: 'Dennis Opaco',
    reviewer: 'Dennis Opaco',
    datePublished: '2026-10-01',
    dateModified: '2026-12-16',
    readingTime: 9,
    reviewedBy: 'Dennis Opaco',
    factsCheckedAgainst: 'GrapheneOS features, usage guide and FAQ as published 16 December 2026.',
    sources: [{ href: 'https://grapheneos.org/features', label: 'GrapheneOS features' }, { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }, { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' }],
    component: WhyChooseGrapheneOSPost
  }
];

export const getBlogPostBySlug = (slug) =>
  blogPosts.find((post) => post.slug === slug) || null;

export const formatBlogDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
