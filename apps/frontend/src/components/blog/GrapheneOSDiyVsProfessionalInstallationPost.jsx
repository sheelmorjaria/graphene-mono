import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 10 — Install GrapheneOS yourself or pay for professional setup?
// GrapheneOS is free. The service is an optional convenience. Do NOT claim
// professional install is inherently safer than a correctly completed
// official install. Service terms from the live flash-service page
// (£84.99 + £20.45 insured UK return; outbound postage is the customer's).

const GrapheneOSDiyVsProfessionalInstallationPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      GrapheneOS is free to download and install. A professional installation service is an
      optional paid convenience for people who want assistance and prefer not to perform the
      process themselves. That is the whole of it: there is nothing a service can do to the
      operating system that you cannot do yourself with the official installer, and a correctly
      completed official installation is exactly as secure as one we would do for you.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="the-official-installers" index="01">The two official ways to install it</SectionHeading>
    <Paragraph>
      GrapheneOS provides two installers and we are not going to write a third one. The{' '}
      <SourceLink href="https://grapheneos.org/install/web">web installer</SourceLink> runs in a
      supported browser and walks you through each step on screen: unlock the bootloader, flash
      the images, re-lock it, verify. The{' '}
      <SourceLink href="https://grapheneos.org/install/cli">command-line installer</SourceLink>{' '}
      does the same from a terminal and, in the project&rsquo;s words, offers a way to install
      without trusting its server infrastructure &mdash; at the cost of needing more understanding.
      For most people the web installer is the right tool. Third-party guides tend to be out of
      date and often contain errors; if you get stuck, the official chat room is the place to ask
      (<SourceLink href="https://grapheneos.org/faq#install">GrapheneOS FAQ: installation</SourceLink>).
    </Paragraph>

    <SectionHeading id="requirements" index="02">What you need before you start</SectionHeading>
    <ComparisonTable
      caption="The official web installer compared with the official command-line installer"
      columns={['', 'Web installer', 'Command-line installer']}
      rows={[
        ['Where it runs', 'A supported browser with WebUSB', 'A terminal on Linux, macOS or Windows with fastboot'],
        ['Trust in the project’s servers', 'Downloads via the browser from the project’s infrastructure', 'Can be done without trusting the project’s server infrastructure, if you understand the process'],
        ['Guidance', 'Step-by-step on screen', 'You follow the written guide yourself'],
        ['Suitable for', 'Most people', 'People who want the CLI and know why they want it'],
        ['Result', 'The same installed, verified GrapheneOS', 'The same installed, verified GrapheneOS']
      ]}
    />
    <Paragraph>
      The project&rsquo;s own position is that for most users the web installer is &ldquo;no less
      secure&rdquo; than the command line, and avoids needing anything beyond a browser. The
      command-line route exists for people who specifically do not want to trust the project&rsquo;s
      servers, and it assumes you understand enough not to follow instructions blindly. If that
      sentence does not describe you, use the web installer.
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">A supported Pixel.</strong> Check the <SourceLink href="https://grapheneos.org/faq#supported-devices">supported device list</SourceLink>; not every Pixel variant is, and no other manufacturer&rsquo;s phone is.</Bullet>
      <Bullet><strong className="text-text-primary">The ability to OEM-unlock.</strong> This is a setting on the phone, and it must be available. A phone sold by a carrier may have it disabled permanently &mdash; being SIM-free does <em>not</em> prove the bootloader can be unlocked. Check before you buy a handset for this purpose.</Bullet>
      <Bullet><strong className="text-text-primary">A computer and a good cable.</strong> The web installer needs a browser with WebUSB; the official page lists which. Use a decent USB-C cable plugged directly into the computer, not a hub &mdash; bad cables and hubs are the most common cause of failed installs.</Bullet>
      <Bullet><strong className="text-text-primary">A full backup.</strong> Installing erases everything on the phone. Photos, messages, app data, two-factor tokens: back them up or accept losing them.</Bullet>
      <Bullet><strong className="text-text-primary">Recovery routes for your accounts.</strong> Before you wipe a phone, confirm you can still log in to your email, password manager and banking from another device.</Bullet>
    </ul>

    <SectionHeading id="diy-vs-professional" index="03">Doing it yourself versus paying someone</SectionHeading>
    <ComparisonTable
      caption="Installing GrapheneOS yourself compared with using a professional installation service"
      columns={['', 'Do it yourself', 'Professional service (ours)']}
      rows={[
        ['Cost', 'Free (your time)', '£84.99 installation + £20.45 insured UK return postage; outbound postage to us is yours'],
        ['Time', 'An hour or two, plus backup time', 'Our stated lead time plus shipping both ways'],
        ['What is installed', 'The official GrapheneOS release', 'The same official GrapheneOS release'],
        ['Bootloader', 'You re-lock it; the installer guides you', 'Re-locked before return, verified boot active'],
        ['Verification', 'You run the official checks', 'We verify every handset; you can and should verify again yourself'],
        ['Data backup', 'Your responsibility', 'Your responsibility — we wipe the phone'],
        ['If something goes wrong', 'Official GrapheneOS support channel', 'Us, within the terms on the service page'],
        ['Security of the result', 'As secure as a correct install', 'No more and no less secure than a correct DIY install']
      ]}
    />
    <Paragraph>
      The last row is the one to read twice. A professional installation is not inherently
      safer than a correctly completed official one. The security of a GrapheneOS phone comes
      from verified boot and the hardware checking the software, not from who pressed the button.
      What a service offers is convenience, a second pair of eyes, and not having to think about
      cables &mdash; all legitimate reasons, none of them a security upgrade.
    </Paragraph>

    <SectionHeading id="our-service" index="04">What our service actually involves</SectionHeading>
    <Paragraph>
      Our <ArticleLink to="/flash-service">flashing service</ArticleLink> costs £84.99, plus
      £20.45 insured return postage by Royal Mail Special Delivery, for a total of £105.44; you
      pay the outbound postage to us. You send us your Pixel, we install the latest stable
      GrapheneOS release, re-lock the bootloader, verify the installation with the official
      checks, and return it by insured next-working-day delivery. Full terms, including the
      consent step and the refund rules, are on the service page; if anything here differs from
      the page, the page is right.
    </Paragraph>
    <WarningCallout title="Before you send any phone to anyone">
      <li>Installing erases the device. Back it up first; no installer can preserve your data.</li>
      <li>Confirm your device can be OEM-unlocked and is on the supported list before paying for a service.</li>
      <li>Remove your SIM and any storage card. You do not need to, and should not, include account passwords.</li>
      <li>Check the returns and cancellation terms before ordering; for consumer rights in the UK see <SourceLink href="https://www.gov.uk/accepting-returns-and-giving-refunds">GOV.UK guidance on returns and refunds</SourceLink>.</li>
    </WarningCallout>

    <SectionHeading id="which-suits-whom" index="05">Who is responsible for what</SectionHeading>
    <Paragraph>
      Two responsibilities do not move, whichever route you take. Backing up your data is
      always yours: no installer, ours or the project&rsquo;s, can preserve what is on the phone.
      And independently verifying the result is always yours as well &mdash; not because anyone
      is untrustworthy, but because the whole design lets you check a phone against keys the
      hardware holds, so there is no reason to rely on anyone&rsquo;s word. Everything in between,
      the actual flashing and re-locking, is what you are choosing whether to do yourself.
    </Paragraph>
    <Paragraph>
      A third responsibility is worth naming. If you install it yourself and something goes
      wrong, the GrapheneOS project&rsquo;s support channel is the place to ask, and they will help
      with the official installer. They cannot help with a third-party guide that told you to do
      something else. If we install it and something goes wrong, you ask us, within the terms
      on the service page. Either way, keep a note of exactly what you did and in what order.
    </Paragraph>

    <SectionHeading id="which-route" index="06">Which route suits whom</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">You already own a supported Pixel and are reasonably comfortable following instructions:</strong> do it yourself. The web installer is good, the money you save is real, and you will understand your phone better for it.</Bullet>
      <Bullet><strong className="text-text-primary">You own a Pixel but the idea of a bootloader makes you nervous, or you do not have a suitable computer:</strong> the service is built for you.</Bullet>
      <Bullet><strong className="text-text-primary">You need a new handset anyway:</strong> buying a Pixel with GrapheneOS already prepared avoids the shipping entirely.</Bullet>
      <Bullet><strong className="text-text-primary">You have a carrier-locked or unsupported phone:</strong> neither route helps until you have hardware that can be unlocked.</Bullet>
    </ul>
    <Paragraph>
      Whichever you choose, read{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">how to verify a GrapheneOS phone</ArticleLink>{' '}
      before you put your data on it &mdash; the procedure is the same whether you did the install
      or we did. If you are moving from another phone, our{' '}
      <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">iPhone</ArticleLink> and{' '}
      <ArticleLink to="/blog/switching-from-samsung-to-grapheneos">Samsung</ArticleLink> migration
      checklists cover the data side, and{' '}
      <ArticleLink to="/blog/grapheneos-uk-banking-apps">the banking-app guide</ArticleLink> is the
      thing to read before you wipe anything.
    </Paragraph>

    <BlogPostCTA primaryLabel="Check If Your Pixel Can Be Prepared" secondaryLabel="See the Flashing Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; installer facts from grapheneos.org, service terms from the live flashing-service page"
      versions="grapheneos.org/install/web and /install/cli, GrapheneOS FAQ, and graphene-security.com/flash-service as published 15 December 2026"
      sources={[
        { href: 'https://grapheneos.org/install/web', label: 'Official web installer' },
        { href: 'https://grapheneos.org/install/cli', label: 'Official CLI installer' },
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ' },
        { href: 'https://graphene-security.com/flash-service', label: 'Graphene Security flashing service' },
        { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK: accepting returns and giving refunds' }
      ]}
    />
  </article>
);

export default GrapheneOSDiyVsProfessionalInstallationPost;
