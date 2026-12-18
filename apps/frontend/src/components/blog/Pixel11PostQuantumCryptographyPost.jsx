import { SectionHeading, SubHeading, Paragraph, ComparisonTable, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 25 — Pixel 11 post-quantum cryptography vs the Pixel 10.
// Sources checked 18 Dec 2026: GrapheneOS post of 30 Nov 2026 (which algorithms
// sign the Pixel 11's firmware and OS), Google Security Blog 10 Dec 2026
// (Tensor G6 / Titan M3 secure boot, 2029 migration target, hybrid app
// signing), GrapheneOS releases page (Pixel 11 experimental, first build
// 2026121000), the GrapheneOS device-lifetime table and the live catalogue.
// The owner's draft carried support windows of 2036/2035 and prices of
// £584.99; the verified figures are August 2033 / August 2032 and the
// catalogue prices observed on the research date.

const Pixel11PostQuantumCryptographyPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Every phone you have ever owned decides whether to trust itself at start-up with the
      same family of cryptography: digital signatures that a sufficiently powerful quantum
      computer could, in theory, forge. The Pixel 11 series, launched in August 2026, is among
      the first to change that. Its Tensor G6 chip and Titan M3 secure element carry
      post-quantum cryptography &mdash; algorithms designed to resist quantum computers &mdash;
      into the root of how the phone verifies its own firmware and operating system when it
      boots. Google describes the two as &ldquo;among the very first mobile chipsets to support
      NIST-standardized post-quantum secure boot, starting in ROM&rdquo; (
      <SourceLink href="https://blog.google/security/post-quantum-security-on-android">Google Security Blog, 10 December 2026</SourceLink>
      ).
    </Paragraph>

    <Paragraph>
      GrapheneOS explained the design choices in a series of posts at the end of November 2026,
      and Google set out its own reasoning the following week. This article translates both
      into plain English: what is signed with which algorithm, why, and how the Pixel
      11&rsquo;s chain of trust compares with the Pixel 10 &mdash; the phone most of our
      customers weigh it against.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="what-post-quantum-means" index="01">What post-quantum cryptography actually is</SectionHeading>

    <Paragraph>
      Most security inside your phone rests on two jobs: encrypting data so nobody can read it,
      and signing data so the phone can prove it is genuine. Today&rsquo;s signatures typically
      use elliptic-curve algorithms such as ECDSA &mdash; fast, compact and, as far as anyone can
      tell, unbroken. The catch is theoretical: a large enough quantum computer could forge
      them, because the problems they rest on are exactly the ones quantum computers are good
      at.
    </Paragraph>

    <Paragraph>
      Nobody has such a machine today, and honest experts do not expect one soon. But standards
      bodies prepared anyway: in 2024 NIST standardised the first purpose-built post-quantum
      algorithms. Two matter here &mdash; ML-DSA, a lattice-based signature algorithm (FIPS 204),
      and SLH-DSA, a hash-based one (FIPS 205). A common deployment pattern is hybrid: sign
      with a classical and a post-quantum algorithm together, so an attacker must break both
      to forge anything &mdash; belt and braces, with the belt being today&rsquo;s proven
      cryptography. Google&rsquo;s own guidance names hybrid deployments, cryptographic agility
      and key rotation as the defences it recommends.
    </Paragraph>

    <SectionHeading id="verified-boot" index="02">How your phone decides what to trust at boot</SectionHeading>

    <Paragraph>
      Verified boot is the chain of trust that runs from the moment you press the power button.
      The root of trust lives in the Titan secure element, which checks the signature on the
      first firmware stage; that stage checks the next, and so on until Android itself is
      verified as genuine. If any signature fails, the phone refuses to boot or warns you
      &mdash; which is why a tampered operating system cannot be slipped onto your device.
    </Paragraph>

    <Paragraph>
      Two properties matter here. Keys baked into the chip at manufacture are permanent for the
      life of the phone. Keys that sign the operating system can be rotated, because the new key
      can be vouched for by the old one. Permanent keys invite caution; rotatable keys allow
      bolder choices &mdash; keep that asymmetry in mind.
    </Paragraph>

    <SectionHeading id="pixel-11-trust-chain" index="03">How the Pixel 11 signs its trust chain</SectionHeading>

    <Paragraph>
      GrapheneOS&rsquo;s{' '}
      <SourceLink href="https://grapheneos.social/@GrapheneOS/117703302978934651">post of 30 November 2026</SourceLink>{' '}
      described two different approaches for two different jobs: the Pixel 11 &ldquo;switched to
      hybrid post-quantum cryptography for signing SoC and secure element firmware&rdquo; using
      ECDSA P-384 and SLH-DSA-128s, but &ldquo;uses pure ML-DSA-65 for signing the OS for
      verified boot rather than hybrid PQC&rdquo;, with the observation that Google
      &ldquo;could rotate the OS key though&rdquo;.
    </Paragraph>

    <ComparisonTable
      caption="What the Pixel 11 signs, and with which algorithm"
      columns={['What is signed', 'Algorithm choice', 'Reasoning']}
      rows={[
        ['SoC and secure element firmware', 'Hybrid: ECDSA P-384 + SLH-DSA-128s', 'Unrotatable keys, so a classical signature stays in the mix'],
        ['The operating system for verified boot', 'Pure ML-DSA-65', 'The rotatable OS key made a bolder pure post-quantum choice affordable']
      ]}
    />

    <Paragraph>
      The firmware side is the cautious one: ECDSA P-384 is a classical elliptic-curve
      signature, and SLH-DSA-128s is the compact setting of NIST&rsquo;s hash-based standard.
      Together they form a hybrid signature &mdash; if one algorithm is ever broken, the other
      still stands. Since those keys are burned into the Tensor G6 and Titan M3 for good,
      Google chose belt and braces for anything permanent.
    </Paragraph>

    <Paragraph>
      The OS side is the striking one: pure ML-DSA-65 &mdash; a lattice-based post-quantum
      signature with no classical backstop &mdash; signs the operating system for verified boot.
      GrapheneOS noted the asymmetry with some bemusement: the bold choice landed on the
      rotatable key, while the unrotatable firmware keys got the hybrid treatment. Defensible
      engineering, but an unusual order to do things in. Google&rsquo;s reasoning for starting
      in hardware at all is the calendar: &ldquo;silicon and boot ROMs require multi-year
      architectural bets made years in advance&rdquo;, and the company has
      &ldquo;accelerated our migration timeline to 2029&rdquo; across its platforms.
    </Paragraph>

    <SectionHeading id="where-the-pixel-10-stands" index="04">Where the Pixel 10 stands</SectionHeading>

    <Paragraph>
      The Pixel 10 series &mdash; Tensor G5, Titan M2 &mdash; signs its boot chain the
      traditional way, with classical signatures throughout: by GrapheneOS&rsquo;s account,
      P-384 for firmware verification and RSA-4096 for the operating system. That is not a
      knock: every other phone you can buy today, including the Pixel 8 and 9 series we
      recommend, is in the same position, and those signatures remain entirely sound.
    </Paragraph>

    <Paragraph>
      The honest framing is longevity, not safety. Both generations carry a seven-year minimum
      guarantee of security updates, so the question is which trust chain ages better across
      it:
    </Paragraph>

    <ComparisonTable
      caption="Pixel 10 series vs Pixel 11 series: the boot chain and support, December 2026"
      columns={['', 'Pixel 10 series', 'Pixel 11 series']}
      rows={[
        ['Chip and secure element', 'Tensor G5, Titan M2', 'Tensor G6, Titan M3'],
        ['Firmware signing', 'Classical (ECDSA P-384)', 'Hybrid post-quantum (ECDSA P-384 + SLH-DSA-128s)'],
        ['OS verified boot signing', 'Classical (RSA-4096)', 'Pure post-quantum (ML-DSA-65)'],
        ['Minimum security updates until', 'August 2032 (10 Pro Fold: October 2032; 10a: March 2033)', 'August 2033'],
        ['GrapheneOS status (December 2026)', 'Fully supported', 'Experimental; first builds 10 December 2026'],
        ['Our shop prices from', '£339.99 (Pixel 10a)', '£594.99']
      ]}
    />

    <SectionHeading id="does-it-matter-today" index="05">Does this matter today?</SectionHeading>

    <Paragraph>
      In practical terms, no &mdash; we would rather say that plainly than sell you a quantum
      bogeyman. Post-quantum signatures do not make a Pixel 11 harder to compromise this
      afternoon; they make its trust chain resilient against a class of computer that does not
      exist yet. The familiar &ldquo;harvest now, decrypt later&rdquo; worry is about encrypted
      data being stored for future decryption; signatures face a weaker version of that threat,
      since forging one requires interacting with the system while it verifies.
    </Paragraph>

    <Paragraph>
      Google did the work anyway because of the calendar: it has set 2029 as its post-quantum
      migration target across its platforms, and a Pixel 11 bought today is guaranteed updates
      until August 2033 (
      <SourceLink href="https://grapheneos.org/faq#device-lifetime">GrapheneOS device-lifetime table</SourceLink>
      ). A phone meant to be trusted for seven years should not carry boot cryptography designed
      only for the year it launched &mdash; and migrations take years, so hardware ready in
      advance is worth having.
    </Paragraph>

    <SectionHeading id="grapheneos-users" index="06">What this means for GrapheneOS users</SectionHeading>

    <Paragraph>
      GrapheneOS ships its own operating system builds, signed with its own keys; when you
      relock the bootloader, the phone verifies GrapheneOS&rsquo;s signature instead of
      Google&rsquo;s. On the Pixel 11 the boot chain is built to verify alternative operating
      systems with ML-DSA as well, and Android 17 QPR2 (December 2026) added support for ML-DSA
      verified boot. GrapheneOS has said it plans to switch that on as part of its Pixel 11
      support. On Pixels 8 through 10, verified boot stays classical, which remains sound.
    </Paragraph>

    <Paragraph>
      GrapheneOS also already uses hybrid post-quantum cryptography on several of its online
      services, and plans to add Android 17&rsquo;s hybrid app signing &mdash;{' '}
      <SourceLink href="https://source.android.com/docs/security/features/apksigning/v3-2">APK Signature Scheme v3.2</SourceLink>,
      which pairs a classical signature with an ML-DSA one &mdash; to all of its standalone app
      releases. The Pixel 11&rsquo;s first months are a reminder to treat the newest generation
      as a work in progress: it launched without usable memory-tagging support in its firmware,
      which held up GrapheneOS until Google&rsquo;s QPR2 update in December 2026 enabled it.
      The first experimental builds for all four Pixel 11 models followed on 10 December (
      <SourceLink href="https://grapheneos.org/releases">GrapheneOS releases</SourceLink>), and
      the project has not said when the series will leave experimental status.
    </Paragraph>

    <SectionHeading id="which-should-you-buy" index="07">Which should you buy?</SectionHeading>

    <Paragraph>
      Our advice is unchanged from our buying guides. The Pixel 10 series remains the mature
      choice &mdash; fully supported, hardened identically by the operating system, with minimum
      updates to August 2032 (March 2033 for the 10a) and prices from £339.99 in our shop. The
      Pixel 11&rsquo;s post-quantum trust chain and August 2033 runway make it the
      enthusiast&rsquo;s pick for the long horizon at £594.99 and up, if you accept experimental
      status while support matures. For the wider field, see{' '}
      <ArticleLink to="/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos">our Pixel 8 vs 9 vs 10 comparison</ArticleLink>,
      the <ArticleLink to="/blog/best-grapheneos-phones-2027">2027 buying guide</ArticleLink> and{' '}
      <ArticleLink to="/blog/pixel-security-update-support-dates">our Pixel support dates guide</ArticleLink>.
    </Paragraph>

    <SectionHeading id="questions-buyers-ask" index="08">Questions buyers ask</SectionHeading>

    <SubHeading id="safer-today">Does post-quantum cryptography make the Pixel 11 safer today?</SubHeading>
    <Paragraph>
      Not in any way you can measure day to day. It does not change your resistance to phishing,
      spyware or theft. What it does is keep the boot trust chain sound across the phone&rsquo;s
      long support life, against a future in which quantum computers might exist.
    </Paragraph>

    <SubHeading id="pixel-10-insecure">Is the Pixel 10 insecure because it uses classical signatures?</SubHeading>
    <Paragraph>
      No. The Pixel 10 uses proven classical cryptography, as do the Pixel 8 and 9 series, and
      all remain entirely sound today. Post-quantum signing is future-proofing, not a fix for a
      present weakness.
    </Paragraph>

    <SubHeading id="what-is-ml-dsa-65">What is ML-DSA-65?</SubHeading>
    <Paragraph>
      ML-DSA-65 is a parameter set of ML-DSA, the lattice-based post-quantum signature
      algorithm standardised by NIST as FIPS 204. The Pixel 11 uses it to sign the operating
      system for verified boot.
    </Paragraph>

    <SubHeading id="grapheneos-pq-verified-boot">Do GrapheneOS users get post-quantum verified boot?</SubHeading>
    <Paragraph>
      On the Pixel 11, in principle yes &mdash; the hardware supports it, Android 17 QPR2 added
      ML-DSA verified boot, and GrapheneOS plans to enable it alongside hybrid post-quantum
      signing for its own apps. Pixels 8 through 10 stay classical, which remains sound.
    </Paragraph>

    <SubHeading id="pixel-11-or-pixel-10">Should I buy a Pixel 11 or a Pixel 10 for the quantum-safe future?</SubHeading>
    <Paragraph>
      Buy on support status and runway first. The Pixel 10 series is the mature GrapheneOS
      choice today; the Pixel 11 offers experimental support with the longest runway of any
      Pixel on sale, to August 2033. The post-quantum trust chain counts in its favour for a
      seven-year purchase, not as a reason on its own.
    </Paragraph>

    <BlogPostCTA primaryLabel="Compare Pixel 10 and Pixel 11 Prices" />

    <FactFile
      updated="2026-12-18"
      reviewedBy="Dennis Opaco; signing choices checked against GrapheneOS's post of 30 November 2026 and Google's Security Blog post of 10 December 2026"
      versions="GrapheneOS device-lifetime table and releases page, Google Security Blog, Android APK Signature Scheme v3.2 documentation and the live catalogue as published 18 December 2026; catalogue prices observed that day. No devices were tested."
      sources={[
        { href: 'https://grapheneos.social/@GrapheneOS/117703302978934651', label: 'GrapheneOS on the Pixel 11 signing choices (30 November 2026)' },
        { href: 'https://blog.google/security/post-quantum-security-on-android', label: 'Google Security Blog: post-quantum security on Android (10 December 2026)' },
        { href: 'https://source.android.com/docs/security/features/apksigning/v3-2', label: 'Android: APK Signature Scheme v3.2' },
        { href: 'https://grapheneos.org/releases', label: 'GrapheneOS releases (Pixel 11 experimental support)' },
        { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS device-lifetime table' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
      ]}
    />
  </article>
);

export default Pixel11PostQuantumCryptographyPost;
