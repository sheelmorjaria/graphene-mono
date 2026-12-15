import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 17 — Secure smartphones for UK small businesses.
// A phone is one part of a security programme. NCSC small-organisations guide
// as the framework. Map requirements to GrapheneOS only where verified; no
// invented customer cases, certifications or managed-service commitments.
// GDPR / Cyber Essentials decisions belong to the organisation.

const SecureSmartphonesSmallBusinessUkPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A secure business phone is part of a broader security programme: supported hardware,
      timely updates, strong authentication, backups, device policies and staff awareness matter
      more than a single device label. This article sets out what a UK small business should
      think about, where GrapheneOS fits, and &mdash; just as importantly &mdash; where it does not.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="the-threats" index="01">What actually goes wrong</SectionHeading>
    <Paragraph>
      For a small business, phone-related incidents tend to come from a short list. None of them
      is exotic, and most are stopped by ordinary good practice rather than by any particular
      handset:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Phishing and smishing.</strong> A convincing message that gets someone to enter a password or approve a sign-in on a fake page.</Bullet>
      <Bullet><strong className="text-text-primary">A lost or stolen phone.</strong> With email, files, saved passwords and possibly an authenticator on it.</Bullet>
      <Bullet><strong className="text-text-primary">A malicious app.</strong> Installed from an unofficial source, or a legitimate-looking app with more access than it needs.</Bullet>
      <Bullet><strong className="text-text-primary">A compromised password.</strong> Reused, weak, or leaked elsewhere and tried on your systems.</Bullet>
      <Bullet><strong className="text-text-primary">An unsupported device.</strong> A phone that no longer receives security updates, running the company email.</Bullet>
    </ul>

    <SectionHeading id="ncsc-framework" index="02">Use the NCSC small-organisations guide as the framework</SectionHeading>
    <Paragraph>
      The UK&rsquo;s National Cyber Security Centre publishes a{' '}
      <SourceLink href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security">guide
      for small organisations</SourceLink> that is the right starting point for any small business,
      and it is free. Its sections map directly onto the list above:
    </Paragraph>
    <ComparisonTable
      caption="NCSC small-organisations guidance mapped to phone-related practice"
      columns={['NCSC guidance', 'What it covers', 'What it means for phones']}
      rows={[
        ['Protecting your devices', 'Supported, updated, locked devices with safe app sources', 'Buy supported hardware; keep updates on; use a strong screen lock; install apps only from official sources'],
        ['Passwords', 'Strong, unique passwords', 'Use a password manager on the phone; never reuse across work and personal'],
        ['Secure your email', 'Protecting the account everything else resets through', 'Multi-factor on email above all; it is the recovery route for every other account'],
        ['Backing up your data', 'Restorable backups, tested', 'Phone data included: photos of receipts, notes, contacts. A backup you have not restored from is a hope'],
        ['Remote working', 'Secure connections and habits outside the office', 'Be careful on public Wi-Fi; keep devices with you; lock when unattended'],
        ['Staff awareness and scams', 'People who know what a scam looks like', 'A brief induction for anyone using a work phone beats any technical control']
      ]}
    />
    <Paragraph>
      The NCSC also publishes specific guidance on{' '}
      <SourceLink href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices">protecting
      your devices</SourceLink>. Read it before you buy anything. The phone is a means to those
      ends, not an end in itself.
    </Paragraph>

    <SectionHeading id="business-vs-consumer" index="03">Business requirements are not consumer requirements</SectionHeading>
    <ComparisonTable
      caption="What a business needs from its phones compared with what an individual needs"
      columns={['Requirement', 'Individual', 'Small business']}
      rows={[
        ['Device lifecycle', 'Replace when it suits', 'A written policy: supported models only, a replacement date before support ends, secure disposal'],
        ['Procurement', 'Whoever sells it', 'Known source, genuine hardware, documented condition'],
        ['Ownership', 'Mine', 'Clear: company-owned, BYOD, or a mix, with rules for each'],
        ['Approved applications', 'Whatever I want', 'A list, from official sources only'],
        ['Device management (MDM/EMM)', 'Not needed', 'Required by some industries and insurers. Check before assuming any handset will fit your MDM'],
        ['Work profile', 'A user feature', 'An organisation-managed profile controlled by your MDM — a different thing'],
        ['Authentication', 'My accounts', 'MFA or passkeys on every work account; recovery routes documented'],
        ['Incident response', 'Change my passwords', 'A written plan: who to call, what to revoke, what to preserve'],
        ['Offboarding', 'N/A', 'Wipe the work profile, revoke accounts, recover the device — on the day someone leaves']
      ]}
    />

    <SectionHeading id="where-grapheneos-fits" index="04">Where GrapheneOS fits, and where to check</SectionHeading>
    <Paragraph>
      GrapheneOS contributes to the <em>device</em> row of that table: a supported Pixel running
      GrapheneOS receives monthly security updates for the manufacturer&rsquo;s support window,
      verified boot stays intact with the bootloader re-locked, apps are sandboxed with the
      controls described in <ArticleLink to="/blog/grapheneos-app-permissions">our permissions
      guide</ArticleLink>, and <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink>{' '}
      let a personal phone carry work apps in a separate, separately encrypted space. These are
      genuine advantages for a small business whose needs stop at &ldquo;supported, updated,
      well-controlled phones&rdquo;.
    </Paragraph>
    <WarningCallout title="Check these before committing any business to GrapheneOS">
      <li>Your MDM or EMM. GrapheneOS user profiles are a user feature, not an enterprise-managed work profile. If your organisation requires MDM-managed work profiles, confirm with your MDM vendor that the handset is supported.</li>
      <li>Your VPN, SSO and corporate apps. Test them on a single handset before buying a fleet. Banking apps and apps that check device certification are the most common failures.</li>
      <li>Microsoft and Google ecosystems. Many enterprise apps assume Google Play Services. Sandboxed Play may cover this; verify per app.</li>
      <li>Contactless payment. Not available. If staff expenses rely on tap-to-pay, plan for cards.</li>
      <li>Compliance checks that require certified devices or specific attestation.</li>
    </WarningCallout>
    <Paragraph>
      We are not able to promise that every enterprise integration works, and we would be
      suspicious of anyone who did. The honest approach is a pilot.
    </Paragraph>

    <SectionHeading id="pilot" index="05">Pilot before you buy a fleet</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">List the essential applications: email, calendar, messaging, line-of-business apps, banking, authenticator, VPN.</li>
      <li className="pl-1">Define what &ldquo;works&rdquo; means for each: sign in, send, receive, approve, restore.</li>
      <li className="pl-1">Take one or two handsets and test every essential app against that definition. Record OS build, app version and result.</li>
      <li className="pl-1">Decide on backup and recovery: where phone data is backed up, and how a replaced phone is restored.</li>
      <li className="pl-1">Set the support arrangement: who staff call, and who handles a lost phone out of hours.</li>
      <li className="pl-1">Only then scale, with the pilot results in hand.</li>
    </ol>

    <SectionHeading id="gdpr" index="06">UK GDPR, Cyber Essentials and what a phone does not do</SectionHeading>
    <Paragraph>
      UK GDPR requires appropriate technical and organisational measures to protect personal
      data (<SourceLink href="https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/">ICO security guidance</SourceLink>).
      A secure handset can be one of those measures. It is not, on its own, compliance. No
      handset or operating system makes a business GDPR-compliant, grants Cyber Essentials
      certification, or substitutes for the policies, records, training and access controls those
      frameworks ask for. The ICO notes that its main security guidance is written for larger
      organisations and directs small businesses to its own small-business hub. Legal and
      compliance decisions belong to your organisation and its advisers; we sell phones and can
      tell you what they do.
    </Paragraph>

    <SectionHeading id="policy-loss-procurement" index="07">Policy, loss and procurement</SectionHeading>
    <SubHeading id="one-page-policy">A one-page phone policy</SubHeading>
    <Paragraph>
      Most small businesses do not need a mobile device management platform; they need a short
      written policy that staff can actually remember. The NCSC&rsquo;s small-organisations guide
      covers the principles; here is what a one-page version for phones looks like, to adapt:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Devices.</strong> Only models on the approved list, bought from the approved source, with at least three years of manufacturer updates remaining on the day of purchase.</Bullet>
      <Bullet><strong className="text-text-primary">Lock.</strong> A six-digit PIN or longer on every device, with biometrics if the handset is not shared. The NCSC&rsquo;s advice, and the one control that matters most on a lost phone.</Bullet>
      <Bullet><strong className="text-text-primary">Apps.</strong> Installed only from the approved sources; no apps from links in messages, ever, including from a colleague.</Bullet>
      <Bullet><strong className="text-text-primary">Accounts.</strong> Multi-factor authentication on every work account, with recovery routes written down and stored somewhere that is not the phone.</Bullet>
      <Bullet><strong className="text-text-primary">Updates.</strong> Installed when prompted, within a week. No exceptions for &ldquo;it can wait until the weekend&rdquo;.</Bullet>
      <Bullet><strong className="text-text-primary">Reporting.</strong> Any suspicious message, any lost device, any unexpected app behaviour: reported the same day to a named person.</Bullet>
      <Bullet><strong className="text-text-primary">Leaving.</strong> On the last day, the device is returned, the work profile is removed, and accounts are revoked before the door closes.</Bullet>
    </ul>
    <Paragraph>
      A policy nobody can recall is not a policy. Read it aloud at induction, keep it to one
      page, and revisit it when the approved-device list changes.
    </Paragraph>
    <SubHeading id="first-hour">If a work phone is lost: the first hour</SubHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Note when and where it went missing, and who was told. This is for the incident record and, if relevant, the insurer.</li>
      <li className="pl-1">Revoke what can be revoked from another device: remote wipe if your set-up has it, active sessions, and any account whose password might have been stored on the handset.</li>
      <li className="pl-1">Check the lock. If the handset had a strong screen lock and full-disk encryption, the data on it is protected; if it did not, treat every account on the phone as exposed.</li>
      <li className="pl-1">Tell anyone affected in line with your organisation&rsquo;s obligations. For personal data, that decision belongs to the organisation and, where relevant, its data-protection adviser.</li>
      <li className="pl-1">Change what let the loss hurt: a missing PIN, a shared password, recovery codes that only existed on that phone.</li>
    </ol>
    <SubHeading id="ask-any-seller">Questions to ask any seller of business handsets</SubHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>Which legal entity is selling, and who provides the warranty? Get the answer in writing.</Bullet>
      <Bullet>How are devices sourced, and is a blacklist status check run on each one?</Bullet>
      <Bullet>Is the bootloader re-locked and the installation verified on every handset, and will you be shown how to verify it yourself?</Bullet>
      <Bullet>What are the returns terms for distance sales, and how do they relate to your statutory rights?</Bullet>
      <Bullet>Will you supply one or two handsets for a pilot before a larger order, and at what price?</Bullet>
    </ul>

    <SectionHeading id="checklist" index="08">A checklist for a small business buying phones</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>Supported models only, with years of updates remaining. Write down the end date.</Bullet>
      <Bullet>Genuine hardware from a source that documents condition and re-locks the bootloader.</Bullet>
      <Bullet>Strong screen lock on every device; biometrics if the handset supports them well.</Bullet>
      <Bullet>Password manager and MFA on every work account, with recovery documented.</Bullet>
      <Bullet>Apps from official sources only; a written list of approved apps.</Bullet>
      <Bullet>Backups that have been tested by restoring from them.</Bullet>
      <Bullet>A written incident plan and a written offboarding step.</Bullet>
      <Bullet>Short awareness briefing for everyone who holds a work phone.</Bullet>
      <Bullet>Essential apps verified on the chosen handset before buying more than one.</Bullet>
    </ul>
    <Paragraph>
      If you would like to discuss a pilot, use our <ArticleLink to="/contact-us">contact page</ArticleLink>{' '}
      and tell us your must-have apps. For the individual-professional view,{' '}
      <ArticleLink to="/blog/mobile-privacy-for-business-professionals">mobile privacy for business
      professionals</ArticleLink> is the companion piece;{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">the verification guide</ArticleLink>{' '}
      explains how to check every handset you receive; and{' '}
      <ArticleLink to="/blog/pixel-security-update-support-dates">the support-dates guide</ArticleLink>{' '}
      tells you how long each model stays patched. For the everyday trade-offs,{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      and <ArticleLink to="/blog/privacy-phone-buying-checklist">the buying checklist</ArticleLink>{' '}
      apply.
    </Paragraph>

    <BlogPostCTA primaryLabel="Discuss Your Requirements for a Business Device Pilot" secondaryLabel="Browse Supported Handsets" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; NCSC and ICO guidance quoted from their published pages. No customer cases are described and no managed service is offered."
      versions="NCSC small-organisations guide and device-protection guidance, ICO security guidance, GrapheneOS usage; as published 15 December 2026. No pilot was conducted by us."
      sources={[
        { href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security', label: 'NCSC small organisations guide' },
        { href: 'https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/protecting-your-devices', label: 'NCSC device protection' },
        { href: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/', label: 'ICO security guidance' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }
      ]}
    />
  </article>
);

export default SecureSmartphonesSmallBusinessUkPost;
