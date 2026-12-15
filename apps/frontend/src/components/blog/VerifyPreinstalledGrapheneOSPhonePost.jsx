import { SectionHeading, SubHeading, Paragraph, Bullet, NumberedSteps, NumberedStep, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 09 — How to verify a preinstalled GrapheneOS phone.
// Follows the official procedure (install/web → Verifying installation →
// Verified boot key hash → Hardware-based attestation). Key facts from the
// primary sources: verified boot checks every image on every boot with keys
// burned into the SoC; Auditor results are NOT shown on the device being
// verified (a second Android device is needed); GrapheneOS permits third-party
// sellers provided they make clear they are not the project.

const VerifyPreinstalledGrapheneOSPhonePost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A phone that displays GrapheneOS branding is not proof of authenticity. Anyone can put a
      boot logo on a device. Owners can independently verify the operating system using official
      GrapheneOS instructions and hardware-backed attestation, and you should do this with any
      third-party-prepared phone, including one bought from us.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="why-verify" index="01">Why verify a phone you bought from anyone</SectionHeading>
    <Paragraph>
      GrapheneOS allows companies to sell devices with it preinstalled, on one condition: they
      must make clear that they are not GrapheneOS or officially associated with the project
      (<SourceLink href="https://grapheneos.org/faq#preinstalled">GrapheneOS FAQ</SourceLink>). That
      permission is not an endorsement. A seller could install the wrong thing, leave the
      bootloader unlocked, or install something that merely looks like GrapheneOS. Verification is
      how you find out, and the whole point of the design is that you do not have to trust the
      seller at all &mdash; you check the phone against keys that only the hardware and the
      GrapheneOS project hold.
    </Paragraph>

    <SectionHeading id="step-1-supported" index="02">Step 1: confirm the model is officially supported</SectionHeading>
    <Paragraph>
      Check the device is on GrapheneOS&rsquo;s list of production-supported devices
      (<SourceLink href="https://grapheneos.org/faq#supported-devices">FAQ: supported devices</SourceLink>),
      and note how long its manufacturer support lasts
      (<SourceLink href="https://grapheneos.org/faq#device-lifetime">device lifetime</SourceLink>).
      A phone at the end of its support window is not a good buy however genuine it is. If the
      model is listed only as experimental, understand what that means before you put your data
      on it.
    </Paragraph>

    <SectionHeading id="step-2-bootloader" index="03">Step 2: confirm the bootloader is locked</SectionHeading>
    <Paragraph>
      Open Settings &gt; About phone and find the bootloader status, or restart into the
      bootloader screen on a PC. It must say <strong className="text-text-primary">locked</strong>.
      An unlocked bootloader means verified boot is not protecting you: software on the phone
      could have been modified, and a seller who left it unlocked has either not finished the job
      or does not understand it. This is the single most common defect in badly prepared phones.
    </Paragraph>

    <SectionHeading id="step-3-verified-boot" index="04">Step 3: check the verified boot key hash</SectionHeading>
    <Paragraph>
      Verified boot checks the entirety of the firmware and operating system images on every
      boot. The public key for the firmware is burned into the processor at the factory and
      cannot be changed, and security updates advance a rollback index stored in the same fuses so
      the phone cannot be quietly downgraded (<SourceLink href="https://grapheneos.org/install/web#verified-boot-key-hash">install/web: verifying installation</SourceLink>).
      What this means practically is that when a genuine GrapheneOS phone boots, the hardware
      itself has confirmed the software is exactly what the GrapheneOS project signed.
    </Paragraph>
    <Paragraph>
      The project publishes a model-specific verified boot key hash and instructions for
      displaying it on the device. Compare the two. Follow the{' '}
      <SourceLink href="https://grapheneos.org/install/web#verified-boot-key-hash">official instructions</SourceLink>{' '}
      for the exact steps and the current hash for your model; we deliberately do not reproduce
      the hashes here, because a stale copy in a blog post is worse than no copy. Do not accept a
      screenshot from the seller as evidence of anything.
    </Paragraph>

    <SectionHeading id="step-4-auditor" index="05">Step 4: run the Auditor app</SectionHeading>
    <Paragraph>
      GrapheneOS provides its own <SourceLink href="https://attestation.app/about">Auditor</SourceLink>{' '}
      app, which uses hardware-based attestation to validate the identity of the device and the
      authenticity and integrity of the operating system. It confirms the device is running a
      verified operating system with a locked bootloader, that no tampering has occurred, and it
      will also detect a downgrade to an older operating system, patch or app version.
    </Paragraph>
    <WarningCallout title="How Auditor works — the bit that surprises people">
      <li>The purpose of Auditor is to obtain information about a device <em>without trusting that device to be honest</em>.</li>
      <li>For that reason, results are not shown on the phone being verified. You need a second Android device running Auditor, and verification is local between the two by QR code.</li>
      <li>GrapheneOS also offers an optional remote attestation service if you want automated periodic checks.</li>
      <li>Follow the <SourceLink href="https://attestation.app/tutorial">Auditor tutorial</SourceLink> for the procedure.</li>
    </WarningCallout>
    <Paragraph>
      Be clear about what this does and does not prove. It confirms the hardware, firmware and
      operating system are genuine and untampered. It does not eliminate every possible risk &mdash;
      it cannot tell you whether an app you install later is safe, or whether the account you
      sign into has already been compromised.
    </Paragraph>
    <SubHeading id="periodic-attestation">Verification is a point in time; make it periodic if it matters</SubHeading>
    <Paragraph>
      An Auditor check proves the state of the phone at the moment you run it. Updates change
      the OS build, and a check you ran on the day the phone arrived says nothing about the
      state it is in six months later. Auditor can schedule periodic attestations, and the
      project&rsquo;s optional remote attestation service lets a second device keep checking a
      phone on a schedule and notify you if a check fails (<SourceLink href="https://attestation.app/about">attestation.app</SourceLink>).
      For most people a manual check after each monthly update is plenty. For a handset used
      for work, or one you are responsible for on someone else&rsquo;s behalf, the scheduled version
      is worth setting up on the day it arrives, while the second device is still in your hand.
    </Paragraph>

    <SectionHeading id="step-5-factory-reset" index="06">Step 5: perform a factory reset before adding your data</SectionHeading>
    <Paragraph>
      The GrapheneOS project recommends a factory reset, from recovery, after you have
      authenticated the operating system and before you put any personal information on the
      device. The reason is simple: a seller may legitimately have tested the phone, and you have
      no way of knowing what accounts or data were on it before it reached you. A reset from
      recovery returns the phone to a clean state on the verified operating system.
    </Paragraph>
    <WarningCallout title="This erases everything on the phone">
      <li>A factory reset is irreversible. Confirm first that the device contains nothing you need.</li>
      <li>Use the official method (<SourceLink href="https://grapheneos.org/usage#recovery-factory-reset">usage guide: recovery factory reset</SourceLink>) rather than improvising.</li>
      <li>Do this before you add accounts, not after.</li>
    </WarningCallout>

    <SectionHeading id="if-verification-fails" index="07">If verification fails</SectionHeading>
    <Paragraph>
      Stop. Do not use the device for anything sensitive &mdash; no accounts, no messages, no
      banking. Do not attempt to fix it yourself by unlocking the bootloader or reflashing; an
      improvised change at this level can make the phone less secure than when you started, and
      on a device with a locked bootloader can render it unusable. Contact the seller and ask them
      to resolve it, or ask in the official GrapheneOS support channel
      (<SourceLink href="https://grapheneos.org/contact">grapheneos.org/contact</SourceLink>) if
      you would rather hear it from the project. A seller who prepared the phone properly will
      not be offended by the question.
    </Paragraph>

    <SectionHeading id="our-checklist" index="08">What we do before a phone leaves us</SectionHeading>
    <Paragraph>
      Every handset we sell goes through the same preparation, and none of it is a reason to
      skip checking yourself: the procedure exists so that you do not have to take a seller&rsquo;s
      word for it, ours included. In order:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>GrapheneOS is installed with the project&rsquo;s official installer, from the current signed release.</Bullet>
      <Bullet>The bootloader is re-locked, so verified boot is active with the GrapheneOS keys and the phone will not boot modified software.</Bullet>
      <Bullet>The verified boot key hash is confirmed against the project&rsquo;s published value for that model.</Bullet>
      <Bullet>The Auditor app is run against every handset from a second device, confirming the OS and the locked bootloader by hardware attestation.</Bullet>
      <Bullet>The phone is factory reset from recovery and shipped in that clean state, so no account or data of ours is ever on it.</Bullet>
    </ul>
    <Paragraph>
      If you are still deciding whether to buy prepared or install it yourself, see{' '}
      <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">install it yourself or pay for professional setup</ArticleLink>.
      For a broader introduction to what you are verifying, start with{' '}
      <ArticleLink to="/blog/what-is-grapheneos">what is GrapheneOS</ArticleLink>, and for how long
      the phone you are checking will stay supported,{' '}
      <ArticleLink to="/blog/pixel-security-update-support-dates">how long your Pixel receives updates</ArticleLink>.
    </Paragraph>

    <BlogPostCTA secondaryLabel="See Our Verification Process" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; procedure cross-checked against the official GrapheneOS installer documentation and attestation.app"
      versions="grapheneos.org/install/web, grapheneos.org/faq, attestation.app/about and attestation.app/tutorial as published 15 December 2026"
      sources={[
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ (third-party preinstalled devices, supported devices)' },
        { href: 'https://grapheneos.org/install/web', label: 'Official web installer: post-installation verification' },
        { href: 'https://attestation.app/about', label: 'Auditor app explanation' },
        { href: 'https://attestation.app/tutorial', label: 'Auditor tutorial' }
      ]}
    />
  </article>
);

export default VerifyPreinstalledGrapheneOSPhonePost;
