import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 04 — GrapheneOS vs iPhone privacy.
// Both are well-defended. Different approaches; no universal winner. ATT is
// specifically cross-company tracking (Apple's own wording); Lockdown Mode is
// an optional, extreme mode for a very few people (Apple's own wording) — not
// equivalent to GrapheneOS's default hardening. Personas and a checklist, not
// a verdict.

const GrapheneOSVsIphonePrivacyPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Both modern iPhones and supported GrapheneOS devices provide substantial security
      protections. They take different approaches to privacy, app distribution, vendor services
      and user control, so neither is the universal winner for every threat model. This article
      sets out what each does well, where each asks you to accept a trade-off, and how to decide
      which fits your situation.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="system-security" index="01">System and hardware security: both strong</SectionHeading>
    <Paragraph>
      Apple&rsquo;s Platform Security documentation describes a design in which sensitive data is
      protected by a dedicated Secure Enclave, the operating system is verified on startup, and
      user data is protected by hardware-backed encryption
      (<SourceLink href="https://support.apple.com/guide/security/welcome/web">Apple Platform Security</SourceLink>).
      This is a serious, well-engineered baseline. GrapheneOS keeps the equivalent Android
      protections on Pixel hardware &mdash; verified boot with the bootloader re-locked, hardware
      encryption, per-app sandboxing &mdash; and adds hardened memory allocation and further exploit
      mitigations on top (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>).
    </Paragraph>
    <Paragraph>
      We are not going to tell you one is &ldquo;more secure&rdquo; than the other. Both have
      teams of competent people finding and fixing vulnerabilities, both ship regular security
      updates, and both have resisted real-world attacks. Any ranking would depend on exactly
      which attack you have in mind, and would be out of date the next time either project
      shipped a patch.
    </Paragraph>
    <SubHeading id="independent-verification">One difference worth weighing: independent verification</SubHeading>
    <Paragraph>
      GrapheneOS is unusual in letting any owner check the running operating system against the
      project&rsquo;s signed releases with a second Android device, using the Auditor app and
      hardware-backed attestation (<SourceLink href="https://attestation.app/about">attestation.app</SourceLink>).
      That matters if &ldquo;can I verify it myself, without trusting the seller or the vendor&rdquo;
      is part of what you want from a phone: on a GrapheneOS handset it is a five-minute
      procedure, and <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">our verification
      guide</ArticleLink> walks through it. It does not make the phone better defended; it makes
      the defence checkable, which is a different and underrated property.
    </Paragraph>

    <SectionHeading id="privacy-controls" index="02">Privacy controls: what each one actually does</SectionHeading>
    <SubHeading id="att">Apple&rsquo;s App Tracking Transparency</SubHeading>
    <Paragraph>
      On an iPhone, apps must ask permission before tracking your activity. Apple&rsquo;s own
      description is precise about what this covers: tracking means linking information that
      identifies you or your device, collected in one app, with information collected in{' '}
      <em>other companies&rsquo;</em> apps and websites, for advertising or to share with data
      brokers (<SourceLink href="https://support.apple.com/en-gb/102420">App Tracking Transparency</SourceLink>).
      That is a meaningful protection against cross-company profiling. It is also narrower than
      it is often described: it governs that specific kind of cross-company tracking, not every
      form of data collection. An app can still collect plenty about you within its own service
      under its own privacy policy.
    </Paragraph>
    <SubHeading id="grapheneos-controls">GrapheneOS&rsquo;s permission model</SubHeading>
    <Paragraph>
      GrapheneOS takes a different approach. There are no Google services collecting anything by
      default, and the controls go further than asking an app nicely: a per-app Network toggle
      and a Sensors toggle can cut an app off from the internet or from motion sensors entirely;
      Storage Scopes and Contact Scopes let you show an app only the specific photos or contacts
      it needs rather than the whole library
      (<SourceLink href="https://grapheneos.org/usage#network-and-sensors-toggle">usage: Network and Sensors toggles</SourceLink>).
      These are different tools solving overlapping problems, and which matters more to you
      depends on whether your concern is profiling across companies or the reach of any single app.
    </Paragraph>
    <SubHeading id="what-neither-covers">What neither approach covers</SubHeading>
    <Paragraph>
      Both models share a boundary that no permission setting crosses: anything you type into an
      app, any account you sign in to, and anything you upload is held by that service under its
      own policy. ATT governs cross-company tracking; the GrapheneOS toggles govern what an app
      can reach on the phone by itself. Neither decides what an app&rsquo;s operator does with the
      data you hand it deliberately. That is why the realistic comparison is about defaults and
      reach, not about which phone makes an app trustworthy.
    </Paragraph>

    <SectionHeading id="lockdown-mode" index="03">Lockdown Mode is not the same thing as hardening by default</SectionHeading>
    <Paragraph>
      Apple&rsquo;s Lockdown Mode is sometimes described as the iPhone equivalent of GrapheneOS.
      It is not, and the difference is important. Apple describes it as &ldquo;an optional,
      extreme protection&rdquo; designed for &ldquo;the very few individuals who, because of who
      they are or what they do, might be personally targeted by some of the most sophisticated
      digital threats&rdquo;, and warns that when it is on &ldquo;your device won&rsquo;t
      function like it usually would&rdquo; (<SourceLink href="https://support.apple.com/en-gb/105120">Lockdown Mode</SourceLink>).
      It is a mode you switch on, for a specific high-risk situation, at the cost of normal
      functionality.
    </Paragraph>
    <Paragraph>
      GrapheneOS&rsquo;s hardening is the default state of the operating system. There is no mode
      to enable and no functionality you give up to get it. These are different designs with
      different purposes, and we would not claim equivalence between them or a definitive ranking
      of exploit resistance. Someone at genuine risk of targeted spyware should take tailored
      advice, not choose a phone from a blog post.
    </Paragraph>

    <SectionHeading id="ecosystem" index="04">Vendor, cloud, apps and ecosystem</SectionHeading>
    <ComparisonTable
      caption="iPhone (iOS) compared with GrapheneOS on a Pixel"
      columns={['', 'iPhone (iOS)', 'GrapheneOS on a Pixel']}
      rows={[
        ['Vendor services', 'Apple services and iCloud integrated', 'No Google services unless you add them; Apple services via web'],
        ['App distribution', 'App Store only (EU alternatives vary by region)', 'F-Droid, Aurora Store, or sandboxed Google Play'],
        ['Cross-company tracking control', 'App Tracking Transparency (opt-in per app)', 'No tracking SDKs by default; Network and Sensors toggles'],
        ['Hardening', 'Strong baseline; Lockdown Mode optional', 'Hardened by default; no mode to enable'],
        ['Encryption', 'Hardware-backed Data Protection', 'Hardware-backed file-based encryption'],
        ['Updates', 'From Apple, typically 5+ years', 'From GrapheneOS, for the manufacturer window (7 years on Pixel 8+)'],
        ['Contactless payments', 'Apple Pay', 'Not available. Use a physical card'],
        ['Ecosystem lock-in', 'iMessage, FaceTime, Apple Watch, AirDrop', 'None; standard Android sharing'],
        ['App compatibility', 'Widest for consumer apps', 'Good for most; certified apps may refuse']
      ]}
    />
    <Paragraph>
      The ecosystem row is the one people underestimate. If your family runs on iMessage, your
      watch is an Apple Watch and your photos live in iCloud, an iPhone is doing a lot of work
      for you that has nothing to do with security. Moving to GrapheneOS means using web versions
      of some Apple services, finding alternatives to others, and accepting that some things will
      be less seamless. That is a legitimate reason to stay.
    </Paragraph>

    <SectionHeading id="personas" index="05">Three situations, three answers</SectionHeading>
    <SubHeading id="persona-apple">You are embedded in the Apple ecosystem</SubHeading>
    <Paragraph>
      iPhone is probably the right choice, and it is a secure one. App Tracking Transparency plus
      sensible app choices gives you real protection against the most common forms of profiling,
      and you keep everything that makes your devices work together. Switching would cost you
      more in convenience than it is likely to gain you in privacy.
    </Paragraph>
    <SubHeading id="persona-android">You are on Android and want fewer Google services, not none</SubHeading>
    <Paragraph>
      GrapheneOS is built for you. Install sandboxed Google Play for the handful of apps that
      need it, keep everything else clear of Google, and use the Network and Sensors toggles on
      the apps you do not fully trust. You lose tap-to-pay and some vendor features; you keep
      the Android app model and gain real control.
    </Paragraph>
    <SubHeading id="persona-high-risk">You have reason to believe you are personally targeted</SubHeading>
    <Paragraph>
      Neither this article nor any phone is sufficient advice for your situation. Seek guidance
      from a qualified professional. Lockdown Mode on an iPhone and a hardened GrapheneOS device
      are both tools a professional might recommend in different circumstances; the choice
      depends on the threat, and it is not one to make from a buying guide.
    </Paragraph>

    <SectionHeading id="checklist" index="06">A checklist instead of a verdict</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>Do the apps you rely on every day work on GrapheneOS? Check before deciding, not after.</Bullet>
      <Bullet>Can you live without contactless payment from the phone?</Bullet>
      <Bullet>How much of your digital life runs through Apple or Google services, and are you willing to move it?</Bullet>
      <Bullet>Is your concern cross-company profiling (ATT helps), a single app&rsquo;s reach (GrapheneOS toggles help), or both?</Bullet>
      <Bullet>Do you have a supported Pixel, or would you need to buy one?</Bullet>
      <Bullet>Do you have a specific, credible threat against you? If so, get professional advice rather than following a checklist.</Bullet>
    </ul>
    <Paragraph>
      If the list feels long, reduce it to three questions. First, does anything you do every day
      require a Google-certified device or an Apple-only service? If yes, you have your answer
      for now. Second, do your banking, messaging and navigation apps work on GrapheneOS, tested
      on the handset you would keep? If not, pause and ask the provider rather than working
      around it. Third, are you willing to lose tap-to-pay and some convenience for finer
      control? If the first two are clear and the third is yes, the migration guide below is the
      next read.
    </Paragraph>
    <Paragraph>
      If you decide GrapheneOS is for you, our guide to{' '}
      <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">switching from iPhone to GrapheneOS</ArticleLink>{' '}
      walks through the migration. For the Android-versus-GrapheneOS comparison specifically, see{' '}
      <ArticleLink to="/blog/grapheneos-vs-android">GrapheneOS vs Android</ArticleLink>; for the
      underlying question of whether to de-Google at all,{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>.
    </Paragraph>

    <BlogPostCTA primaryLabel="Check Your Important Apps, Then Browse" secondaryLabel="Learn About Our Flash Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; Apple claims quoted from Apple Support, GrapheneOS claims from grapheneos.org"
      versions="Apple Platform Security, App Tracking Transparency and Lockdown Mode support pages as published 15 December 2026; GrapheneOS features and usage pages"
      sources={[
        { href: 'https://support.apple.com/guide/security/welcome/web', label: 'Apple Platform Security' },
        { href: 'https://support.apple.com/en-gb/102420', label: 'App Tracking Transparency' },
        { href: 'https://support.apple.com/en-gb/105120', label: 'Lockdown Mode' },
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' },
        { href: 'https://attestation.app/about', label: 'Auditor app and hardware attestation' }
      ]}
    />
  </article>
);

export default GrapheneOSVsIphonePrivacyPost;
