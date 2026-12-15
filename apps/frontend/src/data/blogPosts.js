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

export const blogPosts = [
  {
    slug: 'best-grapheneos-phones-2027',
    title: 'Best GrapheneOS Phones to Buy in 2027: UK Buying Guide',
    description: 'Compare supported GrapheneOS phones in 2027 by UK price, security update lifetime, condition and everyday needs, from an independent UK retailer.',
    keywords: ['best GrapheneOS phone 2027', 'best privacy phone UK', 'best Pixel for GrapheneOS', 'GrapheneOS buying guide'],
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 8,
    reviewedBy: 'Graphene Security editorial; prices checked against the live catalogue on the research date',
    factsCheckedAgainst: 'Catalogue prices and stock observed 15 December 2026; GrapheneOS device-lifetime table and Google Pixel update policy as published on that date',
    sources: [{ href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ: recommended devices and lifecycle' }, { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel hardware specifications' }, { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google Pixel update policy' }, { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }],
    component: BestGrapheneOSPhones2027Post
  },
  {
    slug: 'grapheneos-vs-android',
    title: 'GrapheneOS vs Android: Privacy, Security and App Compatibility',
    description: 'Compare GrapheneOS with stock Android on the same Pixel, including privacy settings, security hardening, sandboxed Google Play and app compatibility.',
    keywords: ['GrapheneOS vs Android', 'GrapheneOS vs stock Pixel', 'GrapheneOS advantages', 'GrapheneOS privacy controls'],
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 7,
    reviewedBy: 'Graphene Security editorial; technical claims cross-checked against grapheneos.org and source.android.com',
    factsCheckedAgainst: 'GrapheneOS usage guide and features pages; Android Open Source Project documentation; as published 15 December 2026',
    sources: [{ href: 'https://source.android.com/docs/security/app-sandbox', label: 'AOSP: Application sandbox' }, { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android app permissions' }, { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' }, { href: 'https://grapheneos.org/usage#sandboxed-google-play-installation', label: 'GrapheneOS usage: sandboxed Google Play' }, { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet support' }],
    component: GrapheneOSVsAndroidPost
  },
  {
    slug: 'grapheneos-vs-iphone-privacy',
    title: 'GrapheneOS vs iPhone Privacy: Which Is Right for You?',
    description: 'Explore iPhone and GrapheneOS privacy strengths, security protections, app limitations and the practical trade-offs of switching between them.',
    keywords: ['GrapheneOS vs iPhone privacy', 'GrapheneOS vs iOS security', 'privacy smartphone', 'iPhone vs GrapheneOS'],
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Graphene Security editorial; Apple claims quoted from Apple Support, GrapheneOS claims from grapheneos.org',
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
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readingTime: 6,
    reviewedBy: 'Graphene Security editorial; technical claims cross-checked against grapheneos.org',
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
    datePublished: '2026-10-01',
    dateModified: '2026-10-01',
    readingTime: 5,
    component: DuressPINPost
  },
  {
    slug: 'why-choose-grapheneos',
    title: 'Why Choose GrapheneOS? Reclaiming Your Mobile Privacy and Security',
    description:
      'GrapheneOS is the gold standard for mobile privacy: zero telemetry, hardened memory allocation, verified boot with a re-locked bootloader, Sandboxed Google Play, per-app network firewall and Storage Scopes — explained in plain English.',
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
    datePublished: '2026-10-01',
    dateModified: '2026-10-01',
    readingTime: 9,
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
