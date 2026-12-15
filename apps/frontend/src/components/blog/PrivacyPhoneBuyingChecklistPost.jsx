import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 24 — What to look for when buying a privacy phone in the UK.
// The conversion piece. Pass/fail worksheet (not an arbitrary score) and a
// print-friendly checklist. No ratings. Experimental and end-of-life devices
// are excluded from the mainstream recommendation by name. Terms are linked,
// not restated; statutory rights summarised from GOV.UK.

const BOX = '☐';

const PRINT_BUTTON_CLASS = 'mb-6 inline-flex items-center gap-2 rounded-md border border-cyan-400/60 px-4 py-2 font-mono text-xs uppercase tracking-wider text-cyan-400 transition-colors hover:bg-cyan-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 print:hidden';

const PrivacyPhoneBuyingChecklistPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Before buying a privacy phone, check whether it receives full security updates, whether
      you can verify its software, whether your important apps work and whether the seller
      provides transparent terms. Those four questions, in that order, are the whole decision.
      This article turns them into a checklist you can take to any seller, including us.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="your-needs" index="01">Start with what you need the phone to do</SectionHeading>
    <Paragraph>
      &ldquo;Privacy phone&rdquo; means different things to different buyers, and the right answer
      depends on which of these you are:
    </Paragraph>
    <ComparisonTable
      caption="What matters most by buyer priority"
      columns={['If your priority is', 'What matters most', 'Start with']}
      rows={[
        ['Everyday privacy', 'A supported device, automatic updates, app permissions you control, no Google account required', 'Articles 01 and 16'],
        ['Personal security: loss, theft, tampering', 'Strong screen lock, full-disk encryption, verified boot with a locked bootloader, and a plan for what to revoke if it is lost', 'Articles 03 and 09'],
        ['Professional confidentiality', 'Separate profiles for work apps, control over what each app can reach, and a check against your organisation&rsquo;s device policy', 'Articles 15, 17 and 18'],
        ['A specific app set', 'Testing every essential app before you buy, because &ldquo;installs&rdquo; and &ldquo;works&rdquo; are different claims', 'Articles 05, 06 and 12'],
        ['A fixed budget', 'Years of support per pound, not the sticker price', 'Articles 07 and 02']
      ]}
    />
    <Paragraph>
      Most buyers are a mix. Write down your own list before reading any product page; the
      rest of this checklist exists to test candidates against it.
    </Paragraph>

    <SectionHeading id="supported-hardware" index="02">Choose supported hardware with years left</SectionHeading>
    <Paragraph>
      The manufacturer&rsquo;s update window sets how long any operating system can keep the
      handset fully patched. For Pixels that is seven years from US availability for the Pixel 8
      generation onwards and five years for the Pixel 6a and 7 generation
      (<SourceLink href="https://support.google.com/pixelphone/answer/4457705?hl=en-GB">Google&rsquo;s
      update policy</SourceLink>), and GrapheneOS depends on it entirely. Two exclusions follow.
      Do not buy a device past its end date: the Pixel 6 and 6 Pro passed theirs in October 2026
      and receive only extended-support releases. And for a mainstream recommendation we do not
      point you at an experimental device: the Pixel 11 series has the longest window on paper,
      but GrapheneOS lists it as experimental, and we say so on every Pixel 11 product page.
      The{' '}
      <ArticleLink to="/blog/best-grapheneos-phones-2027">2027 buying guide</ArticleLink> ranks the
      production models; <ArticleLink to="/blog/pixel-security-update-support-dates">Article 19</ArticleLink>{' '}
      has every end date; and <ArticleLink to="/blog/best-privacy-phones-under-400">what £400
      buys</ArticleLink> shows the budget range alongside the longer-window phones. The Pixel 7
      series is the budget-friendly route, in production support with windows ending in 2027 and
      2028; buy it as a budget option, with the date in mind, not as a five-year phone.
    </Paragraph>

    <SectionHeading id="verify-dont-trust" index="03">Verify the software yourself; do not take a brand&rsquo;s word for it</SectionHeading>
    <Paragraph>
      Independent verification matters more than a seller&rsquo;s branding or broad assurances. The
      GrapheneOS project is explicit that it is &ldquo;not affiliated with or endorse any company
      selling devices with GrapheneOS&rdquo; and recommends verifying any preinstalled handset: check
      the verified boot key hash, factory reset from recovery before first use so that it has
      not been tampered with, and set up attestation with the Auditor app
      (<SourceLink href="https://grapheneos.org/faq#preinstalled-devices">GrapheneOS FAQ</SourceLink>).
      A locked bootloader with GrapheneOS&rsquo;s own keys is what proves the software is genuine;
      an unlocked bootloader means anything could have been done to the phone, however honest
      the seller. <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">Article 09</ArticleLink>{' '}
      is the step-by-step, and the <SourceLink href="https://grapheneos.org/install/web">official
      installer</SourceLink> page carries the key hashes to compare against. If a seller cannot
      tell you how to verify their handsets, that is your answer.
    </Paragraph>

    <SectionHeading id="test-what-you-use" index="04">Test what you actually use</SectionHeading>
    <Paragraph>
      An app installing is not an app working. Define &ldquo;works&rdquo; for each category before you
      test, then test on the handset you will keep:
    </Paragraph>
    <ComparisonTable
      caption="Essential functions to test on a GrapheneOS phone, and what counts as passing"
      columns={['Function', 'What counts as passing', 'Known limits to expect']}
      rows={[
        ['Banking', 'Signs in, shows balances, pays a payee, receives push alerts', 'Some UK apps work only in the owner profile; some refuse on a non-certified device (Article 05)'],
        ['Authentication', 'Authenticator codes generate and transfer; passkeys or SMS 2FA reach you', 'Plan the move of authenticator tokens before wiping the old phone'],
        ['Messaging', 'Messages and calls send and receive; history migrated if you want it', 'Configuration choices affect notifications and backups (Article 06)'],
        ['Calls, SMS, voicemail', 'Everything your network provides works, including Wi-Fi calling if you rely on it', 'Carrier features vary; test on your own SIM'],
        ['Maps and navigation', 'Location fixes, directions, offline maps', 'Location rerouting uses more power unless network location is enabled (Article 12)'],
        ['Contactless payment', 'Not currently possible on the phone', 'Google Wallet requires a certified device; carry a card (Article 23)'],
        ['Accessibility', 'TalkBack, magnification, hearing-aid pairing, switch access: whatever you use daily', 'Android accessibility services are present; test your specific needs'],
        ['Wearables', 'Your watch or earbuds pair and sync the features you use', 'Many wearables depend on Google Play services; some features need sandboxed Play, some do not work'],
        ['Work apps', 'Email, calendar, MDM or SSO as your organisation requires', 'Organisation-managed profiles may not be supported; ask your IT team (Articles 17 and 18)']
      ]}
    />

    <SectionHeading id="total-cost" index="05">Compare total cost, condition and terms</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Delivered cost, not list price.</strong> Add shipping. Our <ArticleLink to="/shipping">shipping page</ArticleLink> has the current rates.</Bullet>
      <Bullet><strong className="text-text-primary">Condition grade, with criteria.</strong> Grades are set by the seller; ours are described on our <ArticleLink to="/faq">FAQ</ArticleLink>. Cosmetic grade says nothing about battery capacity; our warranty covers a battery below 80% within twelve months (<ArticleLink to="/refunds">terms</ArticleLink>), and <ArticleLink to="/blog/buying-refurbished-privacy-phones">Article 20</ArticleLink> explains what else to ask.</Bullet>
      <Bullet><strong className="text-text-primary">Warranty, returns and support.</strong> Read the seller&rsquo;s current terms rather than a summary; ours are on our <ArticleLink to="/refunds">returns and warranty page</ArticleLink>. Your statutory rights sit alongside whatever the seller offers: for online purchases you can cancel within 14 days even if the item is not faulty, and faulty goods entitle you to a refund, repair or replacement (<SourceLink href="https://www.gov.uk/accepting-returns-and-giving-refunds">GOV.UK</SourceLink>).</Bullet>
      <Bullet><strong className="text-text-primary">Support per pound.</strong> Divide the delivered price by the years of support remaining. A cheaper handset with a year left is the most expensive phone you can buy.</Bullet>
    </ul>

    <SectionHeading id="judge-the-seller" index="06">Judge the seller as well as the phone</SectionHeading>
    <Paragraph>
      A transparent seller is easy to evaluate: a registered company with a legal entity you
      can name (we are operated by Privacy Store Ltd), a statement that it is independent of the
      GrapheneOS project rather than implying endorsement, a description of how devices are
      sourced and prepared, and published limitations. We publish ours: Pixel 11 handsets are
      experimental, contactless payment does not work, some banking apps do not run, and
      refurbished grades describe cosmetics and function rather than battery capacity. A seller
      who does not list limitations has some.
    </Paragraph>
    <Paragraph>
      Installing GrapheneOS yourself is free and is what the project recommends; the official
      installer needs no technical background beyond following the steps. Professional
      preparation is a convenience, not a requirement:{' '}
      <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">Article 10</ArticleLink>{' '}
      compares the routes honestly, <ArticleLink to="/flash-service">our flashing service</ArticleLink>{' '}
      installs it on a Pixel you already own, and{' '}
      <ArticleLink to="/products">our catalogue</ArticleLink> sells handsets already installed
      and verified. Whichever route you take, verify the result yourself.
    </Paragraph>

    <SectionHeading id="the-checklist" index="07">The checklist</SectionHeading>
    <Paragraph>
      Nine must-haves. Each is pass or fail; there is no score, because a phone that fails any
      one of them is the wrong phone whatever else it gets right. Print it and take it with you.
    </Paragraph>
    <button
      type="button"
      className={PRINT_BUTTON_CLASS}
      onClick={() => window.print()}
      aria-label="Print this checklist"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
      </svg>
      Print this checklist
    </button>
    <ComparisonTable
      caption="Nine must-pass checks before buying a privacy phone. Tick each box once you have confirmed it yourself."
      columns={['Check', 'Passes when', 'Done']}
      rows={[
        ['Supported model', 'The exact model and variant appears on GrapheneOS&rsquo;s production device list today', BOX],
        ['Verified source', 'The seller is a named legal entity, states how devices are sourced, and runs a blacklist check on every handset', BOX],
        ['Adequate support remaining', 'The manufacturer end date leaves you the years you intend to keep the phone, with margin', BOX],
        ['Genuine installation', 'The bootloader is locked, the boot key hash matches GrapheneOS&rsquo;s, and the Auditor app attests the OS on a second device', BOX],
        ['Compatibility confirmed', 'Every app and function on your own list has been tested on this handset, not assumed', BOX],
        ['Acceptable condition', 'Grade criteria are published, battery condition has been asked about and answered, and water resistance is not assumed', BOX],
        ['Total price', 'Delivered cost including shipping, compared per year of support remaining, not against the sticker price', BOX],
        ['Recovery and migration plan', 'Backups made and verified, authenticator tokens and recovery codes moved, old phone wiped only afterwards', BOX],
        ['Terms accepted', 'Current warranty, returns and delivery terms read on the seller&rsquo;s own pages, and statutory rights understood', BOX]
      ]}
    />
    <Paragraph>
      For depth on any row,{' '}
      <ArticleLink to="/blog/grapheneos-faq-for-buyers">the FAQ</ArticleLink> gives short
      answers and links to the rest, and{' '}
      <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">the installation
      comparison</ArticleLink> helps if you are still deciding whether to buy a handset or
      flash your own.
    </Paragraph>

    <BlogPostCTA primaryLabel="Browse Supported Handsets" secondaryLabel="Explore the Flashing Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; device and verification statements from the GrapheneOS FAQ, update windows from Google's policy, consumer rights summarised from GOV.UK. No scored rating is given; the worksheet is pass/fail by design."
      versions="GrapheneOS FAQ and installer, Google Pixel update policy, GOV.UK returns guidance, catalogue; as published 15 December 2026. Device status reviewed monthly; terms quarterly."
      sources={[
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS recommended devices and third-party seller guidance' },
        { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google Pixel updates' },
        { href: 'https://grapheneos.org/install/web', label: 'Official installer and verified boot key hashes' },
        { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK refunds and returns' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
      ]}
    />
  </article>
);

export default PrivacyPhoneBuyingChecklistPost;
