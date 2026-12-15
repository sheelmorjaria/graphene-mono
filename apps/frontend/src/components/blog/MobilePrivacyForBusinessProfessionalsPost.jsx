import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 18 — Mobile privacy for business professionals.
// Device security AND daily habits. Illustrative day-in-the-life labelled as
// such (no invented client cases). VPN is not anonymity. BYOD follows the
// organisation's policy; GrapheneOS is not a substitute for managed-device
// requirements. Loss/compromise: follow the organisation's response plan.

const MobilePrivacyForBusinessProfessionalsPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Professionals carrying confidential information should consider both device security and
      daily information-handling habits. A privacy-focused handset can help, alongside an
      organisation&rsquo;s approved controls and practices &mdash; it is not a replacement for them.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="the-assets" index="01">What is actually on your phone</SectionHeading>
    <Paragraph>
      Start with the inventory, because it defines the risk. For a solicitor, accountant,
      consultant, doctor or manager, a work phone typically holds:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>Client and colleague messages, some of them confidential.</Bullet>
      <Bullet>A calendar that reveals who you are meeting and when.</Bullet>
      <Bullet>Email, including attachments and threads.</Bullet>
      <Bullet>Contracts, reports, invoices and notes.</Bullet>
      <Bullet>Credentials: saved passwords, session tokens, two-factor codes.</Bullet>
      <Bullet>Business contacts and, often, the metadata of every call.</Bullet>
    </ul>
    <Paragraph>
      The risk is not dramatic. It is that a lost, stolen, borrowed or compromised phone exposes
      some of that to someone who should not see it, or that an app on the phone collects more
      than you realised. The defences are correspondingly unglamorous.
    </Paragraph>

    <SectionHeading id="defensive-basics" index="02">The defensive basics</SectionHeading>
    <ComparisonTable
      caption="Core mobile security practices for professionals"
      columns={['Practice', 'Why it matters', 'How']}
      rows={[
        ['Supported device, updates on', 'Unpatched phones are the easiest target', 'A Pixel with years of updates left; automatic updates enabled'],
        ['Strong screen lock', 'The first barrier on a lost phone', 'A long PIN or passphrase; biometrics if you trust the handset; auto-lock to minutes, not hours'],
        ['Limited lock-screen notifications', 'Message previews on a locked phone are readable by anyone holding it', 'Hide sensitive content on the lock screen; hide work notifications entirely'],
        ['MFA or passkeys on work accounts', 'A password alone is not enough', 'Authenticator app or passkey; recovery routes written down and stored securely'],
        ['Official app sources only', 'Sideloading is how malware arrives', 'F-Droid, Aurora Store or sandboxed Play; never an APK from a link'],
        ['Account recovery planned', 'The day you lose the phone is the wrong day to work out recovery', 'Recovery codes, a second device, a printed copy in a locked drawer']
      ]}
    />
    <Paragraph>
      None of that is specific to GrapheneOS; all of it applies on any phone. The{' '}
      <SourceLink href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security">NCSC
      guide</SourceLink> and the <SourceLink href="https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/">ICO&rsquo;s
      security guidance</SourceLink> cover the same ground for organisations.
    </Paragraph>

    <SectionHeading id="data-minimisation" index="03">Data minimisation, messaging and backups</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Keep less on the phone.</strong>{' '}
        The least risky file is the one you did not download. Work from the document system where
        you can; keep local copies only when you must, and delete them when done.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Use the messaging your organisation has approved, and understand what encryption does and does not do.</strong>{' '}
        End-to-end encryption protects message content in transit and at rest with the provider. It does not stop the recipient screenshotting, forwarding or losing their own phone, and it does not hide metadata such as who messaged whom and when.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Back up, and know what is in the backup.</strong>{' '}
        A backup is a second copy of your confidential data in another place. Use one your organisation has approved, encrypted, and test that you can restore.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Separate work and personal apps.</strong>{' '}
        GrapheneOS <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink>{' '}
        let a personal handset carry work apps in a separate, separately encrypted space. If your organisation manages devices, its managed work profile is the right tool instead.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Share files deliberately.</strong>{' '}
        Send to a named person, not a group; check before you attach; revoke links you no longer need.
      </Bullet>
    </ul>

    <SectionHeading id="travel-and-remote" index="04">Travel and remote working</SectionHeading>
    <Paragraph>
      Outside the office the questions change slightly. Use connectivity your organisation has
      approved; if it provides a business VPN, use it, and understand what it does and does not
      do. A VPN routes your traffic through a trusted server and hides it from the local network.
      It does not make you anonymous to the VPN operator, to the services you sign in to, or to
      your mobile carrier. It is one control, not a complete security or anonymity solution.
    </Paragraph>
    <Paragraph>
      Recognise phishing and use the reporting process. On a phone, a suspicious message is harder
      to scrutinise: a long URL, a sender you half recognise, a request to &ldquo;approve&rdquo; a sign-in.
      If your organisation has a reporting route, use it; if it does not, agree one. Reporting a
      suspicious message takes seconds; a successful sign-in phishing can take weeks to undo.
    </Paragraph>

    <SubHeading id="least-data-habit">Email, documents and the least-data habit</SubHeading>
    <Paragraph>
      The professional&rsquo;s phone usually holds two kinds of data: messages, which arrive whether
      you like it or not, and documents, which are there because someone opened them. Treat the
      second kind as a decision every time. Open a contract from the document system in the
      browser rather than downloading it; if you must download it to read on a train, delete it
      when you get off. Keep work email out of the phone&rsquo;s universal search and widgets if your
      client allows, and resist the convenience of &ldquo;save to device&rdquo; for attachments you will
      only read once. None of this is a GrapheneOS feature; all of it is easier on a phone where
      the file picker shows an app only what you have chosen to share (<ArticleLink to="/blog/grapheneos-app-permissions">Storage
      Scopes</ArticleLink>).
    </Paragraph>
    <SubHeading id="meetings-car-wearables">Meetings, the car and wearables</SubHeading>
    <Paragraph>
      Three everyday situations deserve a sentence each. Video meetings run in the browser or
      through the provider&rsquo;s app; test the camera and microphone permissions once, before the
      first client call, not during it. In the car, Android Auto is supported on GrapheneOS as an
      extension of the compatibility layer, with dedicated toggles, and needs sandboxed Play
      installed (<SourceLink href="https://grapheneos.org/usage#android-auto">usage: Android Auto</SourceLink>);
      set it up while stationary. Wearables are the most common disappointment, because many
      depend on Google Play services for their companion app; test yours before you commit, and
      treat a watch that will not pair as a reason to ask questions rather than a reason to
      abandon the handset.
    </Paragraph>

    <SectionHeading id="byod" index="05">BYOD and client confidentiality</SectionHeading>
    <Paragraph>
      If you use your own phone for work, follow your organisation&rsquo;s policy and the
      professional obligations that apply to your sector &mdash; solicitors, accountants and health
      professionals all have confidentiality rules that predate smartphones and still apply to
      them. GrapheneOS is not an automatic substitute for managed-device requirements: if your
      organisation requires a managed work profile or attestation, a GrapheneOS phone may not
      satisfy that, and the answer is to ask, not to assume.
    </Paragraph>

    <SectionHeading id="loss-or-compromise" index="06">If the phone is lost or you suspect compromise</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Contact your organisation&rsquo;s IT or security lead immediately. Most have a documented response for a lost device; use it.</li>
      <li className="pl-1">Revoke what can be revoked: remote wipe if available, sign out of sessions, rotate passwords from another device.</li>
      <li className="pl-1">Preserve information required for investigation. Note the time, where and how it went missing; keep any messages.</li>
      <li className="pl-1">Follow your professional obligations on notifying anyone affected. That is a decision for you and your organisation, not for a phone seller.</li>
      <li className="pl-1">Before you replace the handset, change what let the loss hurt: the recovery routes, the lock-screen previews, the files you kept locally.</li>
    </ol>

    <SectionHeading id="a-day-in-the-life" index="07">An illustrative day</SectionHeading>
    <Paragraph>
      This is a labelled illustration, not a customer case. It shows how the pieces fit rather
      than what anyone in particular does.
    </Paragraph>
    <ComparisonTable
      caption="Illustrative (hypothetical) day of a consultant using a GrapheneOS phone with two profiles"
      columns={['Time', 'Situation', 'Practice']}
      rows={[
        ['07:30', 'Checks messages on the train', 'Work profile; lock screen shows no preview content'],
        ['09:00', 'Signs in to the client portal from a café', 'Organisation-approved VPN; passkey, not a password'],
        ['11:00', 'Receives a text saying a parcel needs a fee', 'Recognises smishing; reports it; deletes'],
        ['13:00', 'Opens a contract to review', 'Opens it from the document system, does not download'],
        ['15:30', 'Client calls to discuss a sensitive matter', 'Calls back on the approved messaging app; knows the metadata is still visible to the provider'],
        ['18:00', 'Leaves the phone in the office', 'End session on the work profile so its keys are purged from memory'],
        ['22:00', 'Phone is missed on the train home', 'IT lead contacted; remote wipe issued; recovery codes already in a drawer']
      ]}
    />
    <Paragraph>
      Sector-specific claims should be checked by someone qualified in your field; we are not
      that reviewer. For the organisational view,{' '}
      <ArticleLink to="/blog/secure-smartphones-small-business-uk">the small-business guide</ArticleLink>{' '}
      covers policy, MDM and compliance. For the individual comparison with what you may be using
      now, <ArticleLink to="/blog/grapheneos-vs-iphone-privacy">GrapheneOS vs iPhone privacy</ArticleLink>{' '}
      is the relevant piece;{' '}
      <ArticleLink to="/blog/grapheneos-app-permissions">the permissions guide</ArticleLink>{' '}
      explains the controls the illustration relies on; and{' '}
      <ArticleLink to="/blog/mobile-phone-security-myths">the security-myths article</ArticleLink>{' '}
      separates the practices that matter from the ones that do not.
    </Paragraph>

    <BlogPostCTA secondaryLabel="Contact Us About Business Handsets" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; NCSC and ICO guidance quoted from their published pages. The day-in-the-life is illustrative, not a customer case; sector-specific claims have not been reviewed by a sector-qualified reviewer."
      versions="NCSC small-organisations guide, ICO security guidance, Android permissions documentation, GrapheneOS usage; as published 15 December 2026"
      sources={[
        { href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security', label: 'NCSC small organisations guide' },
        { href: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/', label: 'ICO security and BYOD resources' },
        { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android permissions' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }
      ]}
    />
  </article>
);

export default MobilePrivacyForBusinessProfessionalsPost;
