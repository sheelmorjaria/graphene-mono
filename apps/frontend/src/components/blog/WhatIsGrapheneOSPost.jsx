import { SectionHeading, SubHeading, Paragraph, Bullet, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 01 — What is GrapheneOS? A beginner's guide.
// Brief: Graphene_Security_24_Blog_Research_Briefs.md. Facts verified against
// the sources in the FactFile (see docs/seo-geo/evidence/blog-research-sources-2026-12-15.md).

const WhatIsGrapheneOSPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      GrapheneOS is a free, open-source mobile operating system based on Android, designed to
      improve security and privacy on selected hardware. A GrapheneOS phone can run many familiar
      Android apps, with optional Google Play services, but some apps and device features have
      restrictions. It is developed as a non-profit open-source project, was founded in 2014 and
      was formerly known as CopperheadOS (<SourceLink href="https://grapheneos.org/">grapheneos.org</SourceLink>).
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="phone-versus-operating-system" index="01">The phone and the operating system are two different things</SectionHeading>
    <Paragraph>
      When people say &ldquo;a GrapheneOS phone&rdquo;, they mean a Google Pixel handset running
      GrapheneOS instead of the Android software Google ships on it. The Pixel is the hardware.
      The operating system is the software that runs on it, and on a Pixel that software can be
      replaced. GrapheneOS only runs on Pixels, because the project needs specific hardware
      security features that Pixels provide and that most other Android phones do not
      (<SourceLink href="https://grapheneos.org/faq#supported-devices">GrapheneOS FAQ: supported devices</SourceLink>).
    </Paragraph>
    <Paragraph>
      This distinction matters when comparing phones. A Samsung Galaxy and a Pixel both run
      Android, but the Samsung cannot run GrapheneOS, and the differences between a GrapheneOS
      Pixel and a factory Pixel come entirely from the software, not the hardware.
    </Paragraph>

    <SectionHeading id="privacy-versus-security" index="02">Privacy and security are related but not the same</SectionHeading>
    <Paragraph>
      It helps to keep two ideas separate. <strong className="text-text-primary">Privacy</strong>{' '}
      is about what information leaves your phone, and who can collect it: your location, your
      contacts, what you install, when you use an app. <strong className="text-text-primary">Security</strong>{' '}
      is about protecting the phone and its data from being exploited, whether by a malicious
      app, an attacker with the device in hand, or a remote attack. GrapheneOS works on both,
      but with different tools.
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Data minimisation.</strong>{' '}
        No Google apps or services are installed by default, so there is no Google account tied
        to the phone and no Google telemetry running out of the box. You decide what to add.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Finer permissions.</strong>{' '}
        GrapheneOS adds controls the stock OS does not have, such as a per-app Network toggle and
        a Sensors toggle, so an app can be denied internet or motion sensors entirely rather than
        only being asked about location or camera (
        <SourceLink href="https://grapheneos.org/usage#network-and-sensors-toggle">usage: Network and Sensors toggles</SourceLink>).
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Hardening against attacks.</strong>{' '}
        The project strengthens the operating system&rsquo;s defences against whole classes of
        vulnerabilities, including hardened memory allocation and exploit mitigations, and keeps
        verified boot intact by re-locking the bootloader after installation
        (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>).
      </Bullet>
    </ul>
    <Paragraph>
      Android already runs each app in a sandbox so that one app cannot read another&rsquo;s
      data (<SourceLink href="https://source.android.com/docs/security/app-sandbox">AOSP: application sandbox</SourceLink>).
      GrapheneOS builds on that foundation rather than replacing it; the honest framing is
      &ldquo;the same sandbox model, with fewer ways for data to leak out and more barriers to
      exploitation&rdquo;, not a claim that nothing can ever go wrong.
    </Paragraph>

    <SectionHeading id="google-play-is-optional" index="03">Google Play is optional, and that changes what apps work</SectionHeading>
    <Paragraph>
      By default a GrapheneOS phone has no Google Play Store and no Google Play Services, the
      background component many apps rely on for notifications, sign-in and location. You can
      install apps from other stores such as F-Droid or Aurora Store. If you find you need an app
      that depends on Play Services, GrapheneOS lets you install Google Play as an ordinary,
      sandboxed app with no special privileges &mdash; the project calls this{' '}
      <strong className="text-text-primary">sandboxed Google Play</strong>. You choose which
      profile it lives in and which apps are allowed to use it
      (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">usage: sandboxed Google Play</SourceLink>).
    </Paragraph>
    <Paragraph>
      This is the single most practical thing to understand before switching. Some apps work
      without any Google services, many work once sandboxed Play is installed in the same profile,
      and a small but important group &mdash; most often banking apps and anything that checks the
      device&rsquo;s certification &mdash; may refuse to run. We cover that properly in our guide to{' '}
      <ArticleLink to="/blog/grapheneos-uk-banking-apps">UK banking apps on GrapheneOS</ArticleLink>.
    </Paragraph>

    <SectionHeading id="a-normal-day" index="04">What a normal day looks like</SectionHeading>
    <Paragraph>
      For the things most people do most of the time, a GrapheneOS Pixel behaves like any other
      good Android phone. Calls, texts, email, the camera, a browser, music and podcasts all work
      as you would expect. Messaging apps such as Signal work without Google services. Maps is
      the area people ask about most, and the answer is that offline map apps based on
      OpenStreetMap work well, Google-based navigation is a separate question, and we cover it
      in <ArticleLink to="/blog/google-maps-on-grapheneos">Can you use Google Maps on GrapheneOS?</ArticleLink>.
    </Paragraph>
    <Paragraph>
      The two areas where you should check before you commit are banking and contactless
      payments. Google Wallet tap-to-pay depends on device certification that a GrapheneOS phone
      does not have, so plan to carry a physical card. For anything tied to your bank, read our
      compatibility guide and test your own apps before relying on the phone.
    </Paragraph>

    <SectionHeading id="who-should-switch" index="05">Who should switch, and who should wait</SectionHeading>
    <SubHeading id="switching-makes-sense-if">Switching makes sense if you:</SubHeading>
    <ul className="mb-6 space-y-3 list-disc list-inside text-text-secondary space-y-2">
      <Bullet>are willing to spend an hour checking that your must-have apps work, before you depend on the phone;</Bullet>
      <Bullet>are comfortable installing apps from somewhere other than the Play Store, or setting up sandboxed Play;</Bullet>
      <Bullet>want to reduce how much data leaves your phone, and accept that this comes from configuration and habits, not from the operating system alone.</Bullet>
    </ul>
    <SubHeading id="wait-if">Consider waiting if you:</SubHeading>
    <ul className="mb-6 space-y-3 list-disc list-inside text-text-secondary space-y-2">
      <Bullet>depend on an app that will not run without certified Google services &mdash; confirm this first rather than assume;</Bullet>
      <Bullet>need contactless payment from the phone itself;</Bullet>
      <Bullet>are bound by an organisation-approved ecosystem, such as a company-managed device, that does not permit alternative operating systems.</Bullet>
    </ul>
    <WarningCallout title="What GrapheneOS does not do">
      <li>It does not make you anonymous. Your mobile network, the apps you install and the services you sign in to can still identify you.</li>
      <li>It does not guarantee that any particular app will work.</li>
      <li>It does not remove the need for updates, sensible app choices and good passwords.</li>
    </WarningCallout>

    <SectionHeading id="free-versus-prepared" index="06">Install it free, or buy it ready-prepared</SectionHeading>
    <Paragraph>
      GrapheneOS is free. The project publishes an{' '}
      <SourceLink href="https://grapheneos.org/install/web">official web installer</SourceLink>{' '}
      that runs in a supported browser, guides you through unlocking the bootloader, flashing the
      operating system and re-locking it, and then verifying the installation. Anyone comfortable
      following a step-by-step guide can do it themselves on a compatible Pixel. The two things
      to know are that the process erases everything on the phone, and that re-locking the
      bootloader at the end is what restores verified boot &mdash; skipping that step leaves the
      device less secure than a factory Pixel.
    </Paragraph>
    <Paragraph>
      The alternative is to buy a Pixel with GrapheneOS already installed, verified and
      re-locked, or to send us a Pixel you already own through our{' '}
      <ArticleLink to="/flash-service">installation service</ArticleLink>. You are paying for the
      handset and for the installation and verification, never for the operating system. If you
      are weighing the two routes, <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">install it yourself or pay for professional setup</ArticleLink>{' '}
      goes through the trade-offs.
    </Paragraph>

    <SectionHeading id="where-to-next" index="07">Where to go next</SectionHeading>
    <Paragraph>
      If you want the detailed comparison with the software your Pixel shipped with, read{' '}
      <ArticleLink to="/blog/grapheneos-vs-android">GrapheneOS vs Android</ArticleLink>. If you are
      already deciding which handset to buy, our{' '}
      <ArticleLink to="/blog/best-grapheneos-phones-2027">buying guide</ArticleLink> and the{' '}
      <ArticleLink to="/products">catalogue</ArticleLink> list every model we sell with its
      manufacturer security-update window. And if you are curious what the day-to-day trade-offs
      feel like, <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      is the most honest place to start.
    </Paragraph>

    <BlogPostCTA primaryLabel="Explore Supported GrapheneOS Phones" secondaryLabel="See the Installation Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; technical claims cross-checked against grapheneos.org"
      versions="GrapheneOS documentation as published on grapheneos.org, 15 December 2026"
      sources={[
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' },
        { href: 'https://source.android.com/docs/security/app-sandbox', label: 'AOSP: Application sandbox' },
        { href: 'https://grapheneos.org/install/web', label: 'GrapheneOS official web installer' }
      ]}
    />
  </article>
);

export default WhatIsGrapheneOSPost;
