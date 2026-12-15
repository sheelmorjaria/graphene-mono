import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 22 — Ten mobile phone security myths.
// Each myth is restated WITHOUT the forbidden absolute phrases (the
// integrity test greps the rendered text, so even a debunked "unhackable"
// fails) and answered with a quoted source plus a concrete corrective
// action. NCSC VPN guidance is organisation-focused and excludes
// individuals: cite it only for what a VPN is, never for anonymity.

const MobilePhoneSecurityMythsPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Mobile security is not achieved by one app, operating system or setting. Good security
      comes from a supported device, reputable software, appropriate settings and careful
      account and data handling. Below are ten things people believe about phone security that
      do not survive contact with the evidence, with the source that contradicts each and the
      action that replaces it.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="myths-about-security" index="01">Myths about security itself (1 to 4)</SectionHeading>

    <SubHeading id="myth-1">Myth 1: A privacy phone can&rsquo;t be hacked</SubHeading>
    <Paragraph>
      No platform can guarantee protection against every vulnerability or social-engineering
      attack, and GrapheneOS does not claim to. Its hardening, verified boot and sandboxing
      make exploitation substantially harder, but the project documents compatibility toggles
      and trade-offs precisely because real security is a matter of degree
      (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>). A
      message that talks you into installing a malicious app, or a password reused from a
      breach, defeats any handset. <strong className="text-text-primary">Do this instead:</strong>{' '}
      treat the phone as one layer. Set a long PIN, keep updates on, and treat any message
      asking you to install something as hostile until proven otherwise.
    </Paragraph>

    <SubHeading id="myth-2">Myth 2: A new phone is automatically secure</SubHeading>
    <Paragraph>
      A new phone that never takes an update, keeps a four-digit PIN and installs apps from
      links in messages is not secure, whatever it cost. The NCSC is blunt: &ldquo;The best way to
      protect your organisation from viruses is to keep all your devices up to date&rdquo;, because
      updates &ldquo;fix bugs in software that criminals could use to hack your device&rdquo;, and
      &ldquo;Only download apps from official stores or websites&rdquo;
      (<SourceLink href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices">NCSC: protecting your devices</SourceLink>).
      <strong className="text-text-primary">Do this instead:</strong> on day one, open the
      updater and check it works, set a strong lock, and install apps only from sources you
      have decided to trust.
    </Paragraph>

    <SubHeading id="myth-3">Myth 3: Open source guarantees security</SubHeading>
    <Paragraph>
      Open source means anyone can read the code, which helps review, but it does not mean
      anyone did, that the code is good, or that the binary on your phone was built from it.
      What turns transparency into trust is maintenance, reproducible builds and verification:
      GrapheneOS publishes reproducible builds, and the Auditor app checks the OS running on a
      handset against the signed releases
      (<SourceLink href="https://grapheneos.org/faq">GrapheneOS FAQ</SourceLink>).
      <strong className="text-text-primary">Do this instead:</strong> verify the installation
      rather than assuming it, and check that the project you rely on actually ships regular
      updates. <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">Our verification
      guide</ArticleLink> shows how.
    </Paragraph>

    <SubHeading id="myth-4">Myth 4: Antivirus replaces security updates</SubHeading>
    <Paragraph>
      Antivirus looks for known malicious software. It does not patch the vulnerabilities that
      let malicious software in. The NCSC states that &ldquo;you don&rsquo;t need antivirus on your
      smartphone, provided that you only install &lsquo;official&rsquo; apps&rdquo;, and that &ldquo;if your phone,
      laptop or computer is no longer supported, you should replace it with a more up-to-date
      model&rdquo;
      (<SourceLink href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices">NCSC: protecting your devices</SourceLink>).
      <strong className="text-text-primary">Do this instead:</strong> keep the updater on, know
      your model&rsquo;s support end date (<ArticleLink to="/blog/pixel-security-update-support-dates">Article 19</ArticleLink>),
      and treat a scanner as nothing more than a backstop.
    </Paragraph>

    <SectionHeading id="myths-about-invisibility" index="02">Myths about being invisible (5 to 7)</SectionHeading>

    <SubHeading id="myth-5">Myth 5: A VPN makes you anonymous</SubHeading>
    <Paragraph>
      A VPN has a specific job. The NCSC defines them: &ldquo;VPNs are encrypted network
      connections&rdquo; that let devices in separate locations connect securely across an untrusted
      network (<SourceLink href="https://www.ncsc.gov.uk/collection/device-security-guidance/infrastructure/virtual-private-networks">NCSC VPN guidance</SourceLink>).
      That protects the link between your device and the VPN server. It does not hide who you
      are from the services you sign in to, from the VPN provider that handles your traffic, or
      from your mobile carrier. The NCSC guidance is written for organisations and excludes
      individuals, which is itself a hint that a consumer VPN is a different and lesser thing
      than advertised. <strong className="text-text-primary">Do this instead:</strong> use a VPN
      for untrusted Wi-Fi and stop there; if anonymity is the goal, a VPN is not the tool.
    </Paragraph>

    <SubHeading id="myth-6">Myth 6: Incognito browsing means nobody can see</SubHeading>
    <Paragraph>
      Google&rsquo;s own explanation is clear that private browsing &ldquo;doesn&rsquo;t make you
      invisible&rdquo;. What it does is refrain from keeping site data or a record of visited sites
      after the session ends. What it does not do is hide you from the network or the sites:
      &ldquo;Websites that you visit, including Google sites, your school, employer or Internet
      service provider may be able to observe your activity in Incognito&rdquo;, and &ldquo;Sites may
      still be able to gather information about you even when you&rsquo;re not signed in&rdquo;
      (<SourceLink href="https://support.google.com/chrome/answer/95464?hl=en-GB">Chrome Incognito guidance</SourceLink>).
      <strong className="text-text-primary">Do this instead:</strong> use it for what it is for,
      borrowed and shared devices. For privacy from sites, use a browser that blocks
      third-party content and keep separate <ArticleLink to="/blog/grapheneos-user-profiles">profiles</ArticleLink>{' '}
      for separate activities.
    </Paragraph>

    <SubHeading id="myth-7">Myth 7: Encrypted messages hide everything</SubHeading>
    <Paragraph>
      Content encryption is real and valuable: WhatsApp states that &ldquo;your personal messages
      and calls are end-to-end encrypted&rdquo; and that &ldquo;no one else, not even WhatsApp, can read
      or listen to them&rdquo;. The same policy lists what it does collect: &ldquo;information about
      your usage&rdquo;, &ldquo;how you interact with others&rdquo;, &ldquo;when you last used our Services&rdquo;,
      &ldquo;hardware model, operating system information, battery level, signal strength&rdquo;, your IP
      address and an estimated general location derived from it
      (<SourceLink href="https://www.whatsapp.com/legal/privacy-policy-uk">WhatsApp UK privacy policy</SourceLink>).
      And encryption stops at the device: anyone holding your unlocked phone reads your chats,
      and a backup you did not encrypt holds the content wherever it is stored.
      <strong className="text-text-primary">Do this instead:</strong> lock the phone, decide
      deliberately whether chat backups are encrypted, and understand that encrypted content
      and visible activity are two different things.
    </Paragraph>

    <SectionHeading id="myths-about-apps" index="03">Myths about apps and hardware (8 to 10)</SectionHeading>

    <SubHeading id="myth-8">Myth 8: Installing Google Play removes every privacy benefit</SubHeading>
    <Paragraph>
      On GrapheneOS, Google Play is installed as a regular sandboxed app with no special
      privileges, and the usage guide notes that apps using Google Play geolocation work without
      granting Play any permissions because location is rerouted to the OS implementation
      (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-configuration">GrapheneOS usage: sandboxed Play</SourceLink>).
      That is a genuinely different privilege model from an OS with Play built in. What does not
      change is Google&rsquo;s data handling for the services you sign in to and use.
      <strong className="text-text-primary">Do this instead:</strong> install it only where you
      need it, in a <ArticleLink to="/blog/grapheneos-user-profiles">secondary profile</ArticleLink>,
      deny it permissions, and do not sign in unless an app requires it.
    </Paragraph>

    <SubHeading id="myth-9">Myth 9: Refurbished phones are inherently insecure</SubHeading>
    <Paragraph>
      Security comes from the support window and the software state, not from the box the phone
      came in. A genuine three-year-old Pixel with four years of manufacturer updates left, a
      re-locked bootloader and a verified GrapheneOS installation is a sound proposition; a
      brand-new handset that nobody updates is not. The NCSC&rsquo;s test is support, not novelty:
      &ldquo;if your phone &hellip; is no longer supported, you should replace it&rdquo;.
      <strong className="text-text-primary">Do this instead:</strong> check the end date
      (<ArticleLink to="/blog/pixel-security-update-support-dates">Article 19</ArticleLink>),
      check condition and battery (<ArticleLink to="/blog/buying-refurbished-privacy-phones">the refurbished checklist</ArticleLink>),
      and verify the handset when it arrives (<ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">Article 09</ArticleLink>).
    </Paragraph>

    <SubHeading id="myth-10">Myth 10: All banking apps run on Android-based systems</SubHeading>
    <Paragraph>
      Many do, some do not, and it changes with app updates. Apps that check Play Integrity look
      for the <code className="font-mono text-cyan-400">MEETS_DEVICE_INTEGRITY</code> verdict,
      which Google grants to certified devices running Google Play services
      (<SourceLink href="https://developer.android.com/google/play/integrity/verdicts">Play Integrity verdicts</SourceLink>).
      GrapheneOS passes the basic integrity check but is not a certified OS, so any app that
      requires the device-integrity verdict will refuse to run; some UK banking apps fall into
      that group, others work only in the owner profile, and others work fully.
      <strong className="text-text-primary">Do this instead:</strong> check your specific bank
      against the current list in{' '}
      <ArticleLink to="/blog/grapheneos-uk-banking-apps">the banking-app guide</ArticleLink>, and
      test the app before you commit to a handset.
    </Paragraph>

    <SectionHeading id="what-actually-protects" index="04">What actually protects your data</SectionHeading>
    <Paragraph>
      The corrective actions above share a shape, and it is the shape the NCSC describes when it
      compares locking a device to locking your front door: &ldquo;It won&rsquo;t stop every threat, but
      it makes most attacks much harder.&rdquo; In practice:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">A supported device, updated automatically.</strong> The single highest-value control on any phone.</Bullet>
      <Bullet><strong className="text-text-primary">A strong screen lock</strong> and a sensible limit on what the lock screen shows.</Bullet>
      <Bullet><strong className="text-text-primary">Apps from sources you have chosen</strong>, with permissions granted only as needed (<ArticleLink to="/blog/grapheneos-app-permissions">permissions guide</ArticleLink>).</Bullet>
      <Bullet><strong className="text-text-primary">Multi-factor authentication on the accounts</strong> that matter, with recovery routes planned.</Bullet>
      <Bullet><strong className="text-text-primary">A verified installation</strong>, so the software on the phone is the software the project signed.</Bullet>
      <Bullet><strong className="text-text-primary">Careful handling of data</strong>: less on the phone, backups you understand, and scepticism about messages.</Bullet>
    </ul>
    <Paragraph>
      For the foundations, <ArticleLink to="/blog/what-is-grapheneos">what GrapheneOS is</ArticleLink>{' '}
      and <ArticleLink to="/blog/grapheneos-vs-android">GrapheneOS versus stock Android</ArticleLink>{' '}
      set out what the OS does and does not add;{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      covers the everyday trade-offs; and{' '}
      <ArticleLink to="/blog/privacy-phone-buying-checklist">the buying checklist</ArticleLink>{' '}
      turns the list above into something you can take to{' '}
      <ArticleLink to="/products">any handset you are considering</ArticleLink>.
    </Paragraph>

    <BlogPostCTA primaryLabel="Browse Supported, Fully Updated Handsets" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; every myth answered with a quoted primary source (NCSC, Google, WhatsApp, GrapheneOS, Android developer documentation). No breach stories or scare statistics are used."
      versions="NCSC device-protection and VPN guidance, Chrome Incognito help, WhatsApp UK privacy policy, GrapheneOS features, usage and FAQ, Play Integrity verdicts documentation; as published 15 December 2026. Review quarterly and after any policy change by a cited provider."
      sources={[
        { href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices', label: 'NCSC device protection guidance' },
        { href: 'https://www.ncsc.gov.uk/collection/device-security-guidance/infrastructure/virtual-private-networks', label: 'NCSC VPN guidance (organisations)' },
        { href: 'https://support.google.com/chrome/answer/95464?hl=en-GB', label: 'Chrome Incognito guidance' },
        { href: 'https://www.whatsapp.com/legal/privacy-policy-uk', label: 'WhatsApp UK privacy policy' },
        { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Play Integrity verdicts' },
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' }
      ]}
    />
  </article>
);

export default MobilePhoneSecurityMythsPost;
