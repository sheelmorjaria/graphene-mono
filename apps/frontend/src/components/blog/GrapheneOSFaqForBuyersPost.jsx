import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 23 — GrapheneOS FAQ for UK buyers (15 questions).
// Answers are deliberately short and point to the specialist guide for each.
// Q9 (contactless) rests on Google's own Wallet guidance and the Play
// Integrity verdict; no "workaround" is promised. Q15 states the retailer is
// independent and links to current terms pages rather than restating them.

const GrapheneOSFaqForBuyersPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      This guide answers the most common questions people have before choosing a phone with
      GrapheneOS, from everyday apps and navigation to device support, installation and
      purchasing. Each answer is short and links to the detailed guide where there is one.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="quick-answers" index="01">Quick answers</SectionHeading>
    <Paragraph>
      If you only have a minute, these are the short versions. Each one is expanded below.
    </Paragraph>
    <ComparisonTable
      caption="Short answers to the fifteen questions in this FAQ, with pointers to the detailed sections"
      columns={['Question', 'Short answer', 'Read more']}
      rows={[
        ['What is GrapheneOS?', 'A hardened, privacy-focused OS built on Android', 'Question 1'],
        ['Is it free?', 'Yes; you pay for the phone, not the OS', 'Question 2'],
        ['Which phones?', 'Google Pixels; Pixel 7 to 10 series in production, Pixel 11 experimental', 'Question 3'],
        ['Samsung or iPhone?', 'No', 'Question 4'],
        ['Is Google Play required?', 'No; optional and sandboxed', 'Question 5'],
        ['Banking apps?', 'Many UK apps work; some need the owner profile; some refuse', 'Question 6'],
        ['WhatsApp?', 'Yes, generally', 'Question 7'],
        ['Google Maps?', 'Yes, via sandboxed Play, with a power trade-off', 'Question 8'],
        ['Contactless payment?', 'No, not on the phone', 'Question 9'],
        ['Am I anonymous?', 'No', 'Question 10'],
        ['How long are updates?', 'As long as Google supports the handset: up to seven years', 'Question 11'],
        ['How do I verify it?', 'Auditor app on a second Android device', 'Question 12'],
        ['Data migration?', 'Back up, verify the backup, then wipe', 'Question 13'],
        ['DIY or pay for help?', 'Either; the official installer is the project&rsquo;s recommendation', 'Question 14'],
        ['Is Graphene Security official?', 'No; an independent retailer, operated by Privacy Store Ltd', 'Question 15']
      ]}
    />

    <SectionHeading id="basics" index="02">The basics</SectionHeading>

    <SubHeading id="what-is-grapheneos">1. What exactly is GrapheneOS?</SubHeading>
    <Paragraph>
      A privacy and security focused mobile operating system built on the Android Open Source
      Project. It runs the apps Android runs, in hardened form: sandboxed apps, verified boot
      with a re-locked bootloader, exploit mitigations, and optional rather than mandatory
      Google services. It is developed by the GrapheneOS project and is free and open source.
      <ArticleLink to="/blog/what-is-grapheneos">The beginner&rsquo;s guide</ArticleLink> explains
      each piece.
    </Paragraph>

    <SubHeading id="is-it-free">2. Is GrapheneOS free?</SubHeading>
    <Paragraph>
      Yes. The operating system is free and open source, and you can install it yourself with
      the <SourceLink href="https://grapheneos.org/install/web">official web installer</SourceLink>{' '}
      on a supported Pixel. What you pay for is the phone, and, if you choose, for someone to
      source, install and verify it for you. <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">DIY
      versus professional installation</ArticleLink> sets out the difference; our{' '}
      <ArticleLink to="/flash-service">flashing service</ArticleLink> installs GrapheneOS on a
      Pixel you already own.
    </Paragraph>

    <SubHeading id="which-phones">3. Which phones are supported?</SubHeading>
    <Paragraph>
      Google Pixels only. On the research date GrapheneOS lists the Pixel 7 series through the
      Pixel 10 series, including the a-models, the original Fold and the Pro Folds, as
      production devices; the Pixel 6a remains in production support until July 2027; the
      Pixel 6 and 6 Pro have moved to extended support; and the Pixel 11 series is listed as
      experimental. We sell Pixel 11 handsets with that status disclosed on the product page,
      but for a mainstream recommendation we point to a production device. The Pixel 7 series is
      our budget-friendly range: still in production support, with windows ending October 2027
      for the 7 and 7 Pro and May 2028 for the 7a.{' '}
      <ArticleLink to="/blog/pixel-security-update-support-dates">Article 19</ArticleLink> has the
      full table.
    </Paragraph>

    <SubHeading id="samsung-or-iphone">4. Does it work on a Samsung or an iPhone?</SubHeading>
    <Paragraph>
      No. GrapheneOS supports Pixels because they are the only devices that meet the project&rsquo;s
      requirements for hardware security features, verified boot with custom keys and a long
      manufacturer update window. It cannot be installed on other manufacturers&rsquo; handsets or
      on iOS devices. If you are moving from either,{' '}
      <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">the iPhone guide</ArticleLink>{' '}
      and <ArticleLink to="/blog/switching-from-samsung-to-grapheneos">the Samsung guide</ArticleLink>{' '}
      cover the migration.
    </Paragraph>

    <SectionHeading id="apps-and-services" index="03">Apps and services</SectionHeading>

    <SubHeading id="is-play-required">5. Is Google Play required?</SubHeading>
    <Paragraph>
      No. Google Play is an optional component installed as a regular sandboxed app, with no
      special privileges. Some apps need it, or need a Google account, to work; many do not.
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">Is a de-Googled phone right for
      you</ArticleLink> helps you work out which camp your apps are in.
    </Paragraph>

    <SubHeading id="banking-apps">6. Can I use banking apps?</SubHeading>
    <Paragraph>
      Many UK banking apps work; some work only in the owner profile; some refuse to run
      because they check for a certified device. It changes with app updates, so check the
      current list in <ArticleLink to="/blog/grapheneos-uk-banking-apps">the banking-app guide</ArticleLink>{' '}
      and test your bank before you commit to a handset.
    </Paragraph>

    <SubHeading id="whatsapp">7. Can I use WhatsApp?</SubHeading>
    <Paragraph>
      Yes, generally. WhatsApp is compatible with GrapheneOS, and the configuration choices
      that matter are few: whether to install it with or without sandboxed Play, how to handle
      notifications and backups, and how to migrate your chat history.{' '}
      <ArticleLink to="/blog/whatsapp-on-grapheneos">The WhatsApp guide</ArticleLink> walks
      through each.
    </Paragraph>

    <SubHeading id="google-maps">8. Does Google Maps work?</SubHeading>
    <Paragraph>
      Yes, when installed through sandboxed Play, with the trade-offs that entails: location
      requests are rerouted through GrapheneOS&rsquo;s own geolocation implementation rather than
      Google&rsquo;s, which the project notes uses more power unless the opt-in network location
      service is enabled. <ArticleLink to="/blog/google-maps-on-grapheneos">The Maps guide</ArticleLink>{' '}
      covers the alternatives too.
    </Paragraph>

    <SubHeading id="contactless">9. Is contactless payment supported?</SubHeading>
    <Paragraph>
      No, not on the phone. Google&rsquo;s own guidance says Google Wallet may not work in stores
      on phones that &ldquo;run a custom ROM&rdquo; or have &ldquo;modified factory software&rdquo;,
      and that &ldquo;if your phone doesn&rsquo;t meet security requirements, you can&rsquo;t make contactless
      payments&rdquo;
      (<SourceLink href="https://support.google.com/wallet/answer/12200245">Google Wallet help</SourceLink>).
      Apps that check <SourceLink href="https://developer.android.com/google/play/integrity/verdicts">Play
      Integrity</SourceLink> look for a certified device, which GrapheneOS is not. Carry a card,
      use a physical wallet, or a payment device that is itself certified. We do not know of a
      workaround and would be suspicious of anyone claiming one.
    </Paragraph>

    <SectionHeading id="security-and-ownership" index="04">Security and ownership</SectionHeading>

    <SubHeading id="anonymous">10. Does GrapheneOS make me anonymous?</SubHeading>
    <Paragraph>
      No. It reduces what the phone and its apps can collect and leaks far less by default, but
      your carrier still sees the device on its network, every service you sign in to knows who
      you are, and a VPN only moves trust from the local network to the VPN provider. It is a
      strong privacy tool, not an identity change.{' '}
      <ArticleLink to="/blog/mobile-phone-security-myths">The security-myths article</ArticleLink>{' '}
      takes this and nine others apart.
    </Paragraph>

    <SubHeading id="updates">11. How long are security updates available?</SubHeading>
    <Paragraph>
      For as long as Google supports the handset: seven years from US availability for the
      Pixel 8 generation onwards, five years for the Pixel 6a and 7 generation. GrapheneOS
      tracks the monthly Android security bulletins and ships its own releases for as long as
      the vendor code is available.{' '}
      <ArticleLink to="/blog/pixel-security-update-support-dates">Article 19</ArticleLink> lists
      every model&rsquo;s end date.
    </Paragraph>

    <SubHeading id="verify">12. How do I verify my device?</SubHeading>
    <Paragraph>
      With the <SourceLink href="https://grapheneos.org/articles/attestation-compatibility-guide">Auditor
      app</SourceLink> and a second Android device: it attests the running OS against the
      GrapheneOS signed releases and confirms the verified boot key hash, so you know the
      software is genuine and the bootloader is locked.{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">Our verification guide</ArticleLink>{' '}
      walks through it, including the GrapheneOS project&rsquo;s advice to factory reset from recovery
      before first use on any phone bought preinstalled.
    </Paragraph>

    <SectionHeading id="buying-and-switching" index="05">Buying and switching</SectionHeading>

    <SubHeading id="migration">13. What about data migration?</SubHeading>
    <Paragraph>
      Back up the old phone and verify the backup before you wipe it. Contacts and calendars
      sync through whichever account you choose; photos and files copy over a cable or from
      storage you control; WhatsApp has its own migration path; and some things, such as app
      sign-in sessions and authenticator tokens, need re-setting up deliberately.{' '}
      <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">The iPhone guide</ArticleLink>{' '}
      and <ArticleLink to="/blog/switching-from-samsung-to-grapheneos">the Samsung guide</ArticleLink>{' '}
      have the checklists.
    </Paragraph>

    <SubHeading id="install">14. Can I install it myself or pay for help?</SubHeading>
    <Paragraph>
      Either. The <SourceLink href="https://grapheneos.org/install/web">official installer</SourceLink>{' '}
      runs in a browser, needs no technical expertise beyond following the steps, and is what
      the GrapheneOS project recommends. If you would rather not,{' '}
      <ArticleLink to="/flash-service">our flashing service</ArticleLink> installs GrapheneOS on a
      Pixel you already own, and <ArticleLink to="/products">our catalogue</ArticleLink> sells
      Pixels with it already installed and verified.{' '}
      <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">Article 10</ArticleLink>{' '}
      compares the two routes honestly.
    </Paragraph>

    <SubHeading id="official">15. Is Graphene Security official?</SubHeading>
    <Paragraph>
      No. Graphene Security is an independent UK retailer operated by Privacy Store Ltd. It is
      not part of, endorsed by or affiliated with the GrapheneOS project, which states plainly
      that it does not endorse any company selling devices with GrapheneOS. What that means
      for you: verify the handset yourself when it arrives, and read the current{' '}
      <ArticleLink to="/products">prices</ArticleLink>,{' '}
      <ArticleLink to="/shipping">delivery terms</ArticleLink> and{' '}
      <ArticleLink to="/refunds">returns and warranty terms</ArticleLink> on those pages rather
      than relying on a summary, because terms change and this article is not the contract. Our{' '}
      <ArticleLink to="/faq">store FAQ</ArticleLink> answers the day-to-day questions about
      ordering.
    </Paragraph>

    <Paragraph>
      If your question is not here,{' '}
      <ArticleLink to="/blog/privacy-phone-buying-checklist">the buying checklist</ArticleLink>{' '}
      is the most complete route through the decision,{' '}
      <ArticleLink to="/blog/best-grapheneos-phones-2027">the 2027 guide</ArticleLink> ranks the
      current models, and <ArticleLink to="/contact-us">our contact page</ArticleLink> reaches a
      person who uses these phones daily.
    </Paragraph>

    <BlogPostCTA primaryLabel="Browse GrapheneOS Phones" secondaryLabel="Explore the Flashing Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; device status from the GrapheneOS FAQ, contactless limitation from Google's Wallet guidance and Play Integrity documentation. No anonymised support-enquiry data has been included; that remains a pending addition with customer permission."
      versions="GrapheneOS FAQ, usage guide and installer, Google Wallet help, Play Integrity verdicts; as published 15 December 2026. Device lists and app answers reviewed monthly."
      sources={[
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS official FAQ' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' },
        { href: 'https://grapheneos.org/install/web', label: 'GrapheneOS official installer' },
        { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet guidance' },
        { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Play Integrity verdicts' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' },
        { href: 'https://graphene-security.com/flash-service', label: 'Graphene Security flashing service' }
      ]}
    />
  </article>
);

export default GrapheneOSFaqForBuyersPost;
