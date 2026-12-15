import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 20 — Buying a refurbished GrapheneOS phone: UK buyer's checklist.
// Grades quoted from our own FAQ page (already public). No numeric battery
// standard is published by us, so none is invented: say so and tell the
// reader to ask. Battery readouts and water-resistance wording are Google's
// own. Statutory rights from GOV.UK; our returns/warranty terms are linked,
// not restated. Prices are the live 128GB catalogue prices on 15 Dec 2026
// plus the UK Special Delivery rate shown on our shipping page that day.

const BuyingRefurbishedPrivacyPhonesPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A well-maintained refurbished Pixel can be an affordable way to use GrapheneOS, provided
      it remains fully supported, has appropriate hardware condition and can be independently
      verified. Those three conditions are the whole article. Everything else is detail.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="what-refurbished-means" index="01">What &ldquo;refurbished&rdquo;, &ldquo;used&rdquo; and &ldquo;graded&rdquo; actually mean</SectionHeading>
    <Paragraph>
      None of these words has a statutory definition in the UK. A phone described as
      &ldquo;refurbished&rdquo; may have had a screen replaced, a battery fitted, or nothing more
      than a wipe and a test; a &ldquo;used&rdquo; phone may be indistinguishable from a
      &ldquo;refurbished&rdquo; one. What matters is that the seller tells you what was done, and
      that the grade means something specific. Retail grades are not universal, so never compare a
      &ldquo;good&rdquo; from one seller with a &ldquo;good&rdquo; from another.
    </Paragraph>
    <Paragraph>
      Our own catalogue uses three grades, described on our{' '}
      <ArticleLink to="/faq">FAQ page</ArticleLink>: <strong className="text-text-primary">Excellent</strong>,
      like new with no visible signs of use; <strong className="text-text-primary">Good</strong>,
      minimal signs of use, fully functional; and <strong className="text-text-primary">Fair</strong>,
      visible wear but fully functional. Those descriptions are about cosmetics and function.
      They are not a battery measurement, and we come back to that in a moment, because it is the
      part buyers most often assume they know and do not.
    </Paragraph>

    <SectionHeading id="the-checklist" index="02">The checklist</SectionHeading>
    <Paragraph>
      Work through this in order. The first item decides whether the rest is worth doing.
    </Paragraph>
    <ComparisonTable
      caption="Checks to make before buying a refurbished phone for GrapheneOS, in order"
      columns={['Check', 'Why it matters', 'How to do it']}
      rows={[
        ['Support end date', 'An operating system cannot fully patch firmware and hardware components after the manufacturer stops. A cheap phone with months of support left is not a bargain', 'Look the exact model up in our support-dates table (Article 19). Exclude anything past its date; think hard about anything under two years'],
        ['Exact model and variant', 'Support dates differ within a generation (a, Pro, Pro XL and Fold are all different), and so are parts and values', 'Compare Settings > About phone > Model with the listing. Check storage and colour too'],
        ['Carrier lock', 'GrapheneOS warns that devices sold in partnership with specific carriers may be locked by the carrier, which prevents installing the OS. Mostly a US issue, but ask', 'Ask the seller to confirm the handset is not a carrier-locked variant. On a preinstalled phone, confirm the bootloader is re-locked (see Article 09)'],
        ['Lawful sourcing and blacklist status', 'A phone reported lost, stolen or with unpaid finance can be blocked on every UK network, sometimes months after you buy it', 'Ask how devices are sourced and whether an IMEI status check was done. Run your own check before you rely on the handset'],
        ['Screen, buttons, cameras, speakers, microphone, charging, connectivity, storage', 'Grade descriptions do not test function; a handset can be cosmetically perfect and still have a dead microphone or a flaky charging port', 'Make a call, record a video with sound, test every camera, plug in a cable, join Wi-Fi, check Bluetooth, confirm the reported storage matches the listing'],
        ['Battery', 'Capacity is not cosmetic grade. A like-new handset can have a worn battery', 'See the next section. Ask the seller how battery condition was measured on that model'],
        ['Genuine installation', 'A preinstalled phone can carry modified software. Only you can verify it', 'Follow Article 09: check the verified boot key hash, set up attestation with the Auditor app, and factory reset from recovery before first use, as the GrapheneOS project recommends'],
        ['Receipt, warranty provider, returns', 'Your rights depend on who sold it to you and what they put in writing', 'Receipt in the legal entity&rsquo;s name; warranty provider named; returns terms in writing. Statutory rights sit alongside, not beneath, the seller&rsquo;s policy']
      ]}
    />
    <Paragraph>
      On the last-but-one row, it is worth quoting the project directly. The GrapheneOS FAQ
      says: &ldquo;We are currently not affiliated with or endorse any company selling devices with
      GrapheneOS&rdquo;, and that its official recommendation is to buy a supported device and install
      it yourself. It also lists what to do if you buy preinstalled: make sure it is not near
      end of life, verify it is running genuine GrapheneOS by checking the verified boot key
      hash, factory reset from recovery before first use so that it has not been tampered with,
      and set up attestation via the Auditor app
      (<SourceLink href="https://grapheneos.org/faq#preinstalled-devices">GrapheneOS FAQ: preinstalled devices</SourceLink>).
      We agree with all of it, and{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">our verification guide</ArticleLink>{' '}
      walks through the steps. We would rather you checked our handsets than trusted us.
    </Paragraph>

    <SectionHeading id="battery" index="03">Battery health: capacity is not cosmetic grade</SectionHeading>
    <Paragraph>
      Google&rsquo;s own guidance is the best starting point, because it is the manufacturer stating
      what its batteries are designed to do. Provided you charge as Google advises, a Pixel
      battery is &ldquo;designed to keep at least 80% of its initial capacity&rdquo; up to a certain
      number of charge cycles: about 800 cycles for the Pixel 3 through 8 Pro and the original
      Fold, and about 1,000 cycles for the Pixel 8a onwards. Beyond that, Google recommends
      replacement. It also notes that all batteries are consumable components and are not meant
      to last indefinitely, and that temperature, charging and discharging habits and usage all
      contribute to capacity loss
      (<SourceLink href="https://support.google.com/pixelphone/answer/15738128?hl=en">Google: Pixel battery capacity and health</SourceLink>).
    </Paragraph>
    <Paragraph>
      Google&rsquo;s software exposes some of this, but not on every model, and not uniformly:
    </Paragraph>
    <ComparisonTable
      caption="Battery readouts in Google's Pixel software by model, as described by Google"
      columns={['Models', 'Design target (Google)', 'Cycle count', 'Battery health status']}
      rows={[
        ['Pixel 6a, 7, 7 Pro, 7a, 8, 8 Pro', 'About 80% capacity to roughly 800 cycles', 'Not listed as available', 'Google states these models do not indicate battery health status'],
        ['Pixel 8a and later', 'About 80% capacity to roughly 1,000 cycles', 'Settings > About phone > Battery information, with assembly and first-use dates', 'Settings > Battery > Battery health: Normal or Reduced, with an estimated capacity']
      ]}
    />
    <WarningCallout title="Three things to be clear about">
      <li>Those readouts are part of Google&rsquo;s Pixel software. Whether a particular readout appears on another Android-based system, including GrapheneOS, depends on the model and software version. Do not read their absence as evidence of a bad battery, or their presence as proof of a good one.</li>
      <li>We do not publish a numerical minimum battery capacity for the handsets we sell. Our Fair grade says &ldquo;good battery&rdquo;, which is a description, not a measurement. If battery capacity matters to you, and it should, ask us how it was assessed on the model you are considering before you buy.</li>
      <li>A cycle count is a better guide than a cosmetic grade, and a measured capacity is better than both. Ask for whichever the seller has.</li>
    </WarningCallout>

    <SectionHeading id="water-resistance" index="04">Water resistance is not a permanent property</SectionHeading>
    <Paragraph>
      A new Pixel is rated IP68, and Google&rsquo;s own technical specifications carry the caveat
      that matters here: the device is designed to comply with the rating when it leaves the
      factory, but it is not waterproof; and &ldquo;water resistance and dust resistance aren&rsquo;t
      permanent conditions and will diminish or be lost over time due to normal wear and tear,
      device repair, disassembly or damage&rdquo;
      (<SourceLink href="https://support.google.com/pixelphone/answer/7158570?hl=en-GB">Google: Pixel technical specifications</SourceLink>).
      Any repair, including a screen or battery replacement, can affect it. Do not assume a used
      or refurbished handset retains the ingress protection it had when new, and treat any seller
      who promises that it does with the scepticism the manufacturer&rsquo;s own wording invites.
    </Paragraph>

    <SectionHeading id="paperwork" index="05">Receipt, warranty, returns and your statutory rights</SectionHeading>
    <Paragraph>
      Keep these separate in your head, because they are separate in law:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">The receipt</strong> names the seller. On a refurbished phone sold by a third party, the warranty you have is the seller&rsquo;s, because the manufacturer&rsquo;s warranty generally does not extend to later owners. Ask who provides the warranty and get it in writing.</Bullet>
      <Bullet><strong className="text-text-primary">The seller&rsquo;s policy</strong> is whatever the seller publishes. Our current returns and warranty terms are on our <ArticleLink to="/refunds">returns and warranty page</ArticleLink> and <ArticleLink to="/shipping">shipping page</ArticleLink>; read them rather than relying on a summary here, because terms change and a blog article is not the contract.</Bullet>
      <Bullet><strong className="text-text-primary">Your statutory rights</strong> exist regardless of the seller&rsquo;s policy. GOV.UK sets them out: for online orders you have the right to cancel within 14 days of receiving the item even if it is not faulty, with a refund within 14 days of the seller getting it back, including the cost of standard delivery; and if an item is faulty, not as described, or does not do what it is supposed to, you are entitled to a refund, repair or replacement (<SourceLink href="https://www.gov.uk/accepting-returns-and-giving-refunds">GOV.UK: returns and refunds</SourceLink>). A seller can offer more than this. It cannot offer less.</Bullet>
    </ul>

    <SectionHeading id="two-models" index="06">Two models compared on what you actually get</SectionHeading>
    <Paragraph>
      Prices are our live 128GB catalogue prices on the research date, plus UK Royal Mail
      Special Delivery at the rate shown on our shipping page that day. &ldquo;Delivered&rdquo; means
      the handset plus that delivery charge; it is not a quote.
    </Paragraph>
    <ComparisonTable
      caption="Pixel 8 and Pixel 9 refurbished, 128GB, compared on delivered price and remaining support on 15 December 2026"
      columns={['', 'Pixel 8', 'Pixel 9']}
      rows={[
        ['Fair: delivered', '£275.44', '£355.44'],
        ['Good: delivered', '£335.44', '£405.44'],
        ['Excellent: delivered', '£420.44', '£485.44'],
        ['Minimum updates until', 'October 2030 (about 3 years 10 months)', 'August 2031 (about 4 years 8 months)'],
        ['GrapheneOS status', 'Production', 'Production'],
        ['Fair grade, cost per supported year', 'About £71', 'About £75'],
        ['Where it makes sense', 'The lowest entry price into a handset with several full years of support left', 'One more year of support and a newer battery generation with a 1,000-cycle design target']
      ]}
    />
    <Paragraph>
      Read the last row carefully rather than the first. The Pixel 8 is cheaper to buy and
      marginally cheaper per supported year; the Pixel 9 carries a longer window and, as a
      newer handset, is likely to have had less use before it reached the shelf. Neither is a
      wrong answer, and the difference is small enough that condition and battery should decide
      it. What is a wrong answer is stepping down to something past or near its support end
      because it is cheaper still. Our catalogue includes Pixel 7-series handsets for buyers with
      a specific short-term need; their support ends in 2027 and 2028, and the GrapheneOS
      project&rsquo;s own advice is not to buy a near-end-of-life device. We publish the end date on
      every product page so you can make that call yourself.
    </Paragraph>
    <Paragraph>
      For the wider picture, <ArticleLink to="/blog/privacy-phone-buying-checklist">the buying
      checklist</ArticleLink> covers everything on this page and more in a form you can print;
      <ArticleLink to="/blog/pixel-security-update-support-dates">the support-dates guide</ArticleLink>{' '}
      is the table to check every handset against;{' '}
      <ArticleLink to="/blog/best-privacy-phones-under-400">what £400 buys</ArticleLink> shows what
      the Fair and Good budgets reach; and{' '}
      <ArticleLink to="/blog/grapheneos-battery-life-performance">the battery-life guide</ArticleLink>{' '}
      explains what else affects endurance once you own the phone. When yours arrives,{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">verify it</ArticleLink> before
      you put anything on it.
    </Paragraph>

    <BlogPostCTA primaryLabel="Browse Refurbished GrapheneOS Phones" secondaryLabel="Read Our Returns and Warranty Terms" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; Google battery and durability wording quoted from its published pages; consumer-rights summary taken from GOV.UK. Retailer policy wording has not been legally reviewed; the article links to, rather than restates, our terms."
      versions="Google Pixel battery guidance and technical specifications, GrapheneOS FAQ (preinstalled devices), GOV.UK returns guidance; catalogue prices and UK delivery rate as published 15 December 2026. Review prices before each republication and terms quarterly."
      sources={[
        { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel technical specifications and durability notes' },
        { href: 'https://support.google.com/pixelphone/answer/15738128?hl=en', label: 'Google Pixel battery guidance' },
        { href: 'https://grapheneos.org/faq#preinstalled-devices', label: 'GrapheneOS FAQ: third-party purchase guidance' },
        { href: 'https://www.gov.uk/accepting-returns-and-giving-refunds', label: 'GOV.UK returns and refunds law' }
      ]}
    />
  </article>
);

export default BuyingRefurbishedPrivacyPhonesPost;
