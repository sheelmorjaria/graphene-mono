import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 02 — Best GrapheneOS phones to buy in 2027.
// Prices are the catalogue's cheapest BUYABLE configuration observed on
// 15 December 2026; support dates are the OEM minimum from the GrapheneOS
// device-lifetime table. Editorial judgements, not benchmark results. Pixel 11
// excluded: experimental on the research date.

const ROWS = [
  ['Pixel 7', '£229.99 / £250.44', '128GB, 256GB', 'October 2027', 'Budget-friendly; the shortest window'],
  ['Pixel 7 Pro', '£239.99 / £260.44', '128GB', 'October 2027', 'Budget-friendly; Pro camera, short window'],
  ['Pixel 7a', '£229.99 / £250.44', '128GB', 'May 2028', 'Budget-friendly; updates to May 2028'],
  ['Pixel 8a', '£264.99 / £285.44', '128GB, 256GB', 'May 2031', 'Entry-level value'],
  ['Pixel 9a', '£319.99 / £340.44', '128GB, 256GB', 'April 2032', 'Balanced value, longer life'],
  ['Pixel 10a', '£339.99 / £360.44', '128GB, 256GB', 'March 2033', 'Longest window among non-experimental models'],
  ['Pixel 9', '£334.99 / £355.44', '128GB, 256GB', 'August 2031', 'Compact flagship of its year'],
  ['Pixel 9 Pro XL', '£374.99 / £395.44', '128GB to 1TB', 'August 2031', 'Large screen, more storage tiers'],
  ['Pixel 10', '£409.99 / £430.44', '128GB, 256GB', 'August 2032', 'Newest non-experimental base model'],
  ['Pixel 10 Pro', '£484.99 / £505.44', '128GB to 1TB', 'August 2032', 'Premium requirements'],
  ['Pixel 10 Pro XL', '£514.99 / £535.44', '256GB to 1TB', 'August 2032', 'Largest non-foldable'],
  ['Pixel 10 Pro Fold', '£729.99 / £750.44', '256GB to 1TB', 'October 2032', 'Large foldable screen']
];

const BestGrapheneOSPhones2027Post = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      The best GrapheneOS phone is not necessarily the newest or most expensive. Compare current
      production support, how many guaranteed manufacturer updates remain, the handset&rsquo;s
      condition, what you need it to do every day, and the total delivered cost &mdash; in that order.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="how-we-chose" index="01">How this list is decided</SectionHeading>
    <Paragraph>
      Every phone in our picks meets four conditions. It is officially supported by GrapheneOS for
      production use, not experimentally. It has a meaningful number of years of guaranteed
      manufacturer security updates left, because GrapheneOS can only keep a phone fully patched
      for as long as Google ships device-support code for it. It is a genuine Pixel, verified and
      re-locked before sale. And it was in stock on the research date. Our budget-friendly range,
      the Pixel 7 series, meets all of these except the second: it is in production support and
      verified like everything else we sell, but its window ends in 2027 and 2028, so it appears
      in the comparison table with its dates rather than among the picks.
    </Paragraph>
    <Paragraph>
      What this list does not do is rank phones by benchmark performance. We have not run
      synthetic tests and would not present the results as buying advice if we had. The
      categories below are editorial judgements about which handset fits which need, based on
      the published specifications, the manufacturer&rsquo;s update commitment and the prices in
      our catalogue. Prices are the cheapest configuration that can actually be bought today, for
      a Fair-grade handset in the smallest storage tier; higher grades and larger storage cost
      more. Standard UK delivery is £10.85, £13.85 or £20.85 depending on the order&rsquo;s value
      (<ArticleLink to="/shipping">shipping page</ArticleLink>).
    </Paragraph>

    <Paragraph>
      Four factors, in this order:
    </Paragraph>
    <ComparisonTable
      caption="The four factors used to judge each phone, in priority order"
      columns={['Factor', 'What it means', 'Why it comes first']}
      rows={[
        ['Production support', 'GrapheneOS lists the device as fully supported, not experimental.', 'A phone that is not production-supported today may change under you, and you should not depend on it.'],
        ['Updates remaining', 'Years until the manufacturer minimum guarantee ends.', 'GrapheneOS cannot patch firmware the manufacturer no longer supports. This sets the useful life of the phone.'],
        ['Condition and battery', 'Grade, battery health and whether the bootloader has been re-locked.', 'A used handset is only a good buy if it has been checked. Our grading and what it means is on the product pages.'],
        ['Price and hardware', 'Delivered cost, camera, screen, storage and RAM.', 'Matters for how you will use the phone. Does not change your security posture at all.']
      ]}
    />

    <SectionHeading id="comparison" index="02">Supported GrapheneOS phones compared</SectionHeading>
    <Paragraph>
      &ldquo;From&rdquo; prices were checked on 15 December 2026 and move with the second-hand
      market. Support dates are the manufacturer&rsquo;s minimum guaranteed update window from the{' '}
      <SourceLink href="https://grapheneos.org/faq#device-lifetime">GrapheneOS device-lifetime table</SourceLink>;
      Google promises seven years of OS and security updates from launch for the Pixel 8
      generation onwards (<SourceLink href="https://support.google.com/pixelphone/answer/4457705?hl=en-GB">Google Pixel update policy</SourceLink>).
    </Paragraph>
    <ComparisonTable
      caption="GrapheneOS phones compared by starting price, delivered UK price, storage, security update window and suitability"
      columns={['Model', 'From / delivered', 'Storage', 'Updates until', 'Best for']}
      rows={ROWS}
    />
    <Paragraph>
      The Pixel 7, 7 Pro and 7a at the top of the table are our budget-friendly range: the
      cheapest way into a phone running GrapheneOS with the same verified boot, hardening and
      app controls as every other model, and a sound choice when the price comes first, for a
      first GrapheneOS handset, or for a second phone. What you are trading is time. Manufacturer
      support ends in October 2027 for the 7 and 7 Pro and May 2028 for the 7a, after which
      GrapheneOS can offer only extended-support releases. The original Pixel Fold, with a
      window to June 2028, sits in the same bracket. Buy one on purpose, with the end date in
      mind, and decide now what replaces it.
    </Paragraph>
    <SubHeading id="why-not-pixel-7">The budget option, and what its shorter window means</SubHeading>
    <Paragraph>
      The arithmetic is simple. A Pixel 7 at around £230 has updates until October 2027 &mdash;
      under a year from the research date. A Pixel 8a at around £265 has updates until May 2031,
      four and a half years longer, for roughly £35 more. Spread over the useful life of each
      phone, the 8a is the cheaper device by a wide margin, and for those extra years it is
      receiving the monthly security patches that are the whole reason to run GrapheneOS. Once
      the manufacturer stops supplying device-support code, GrapheneOS moves the phone to{' '}
      <SourceLink href="https://grapheneos.org/faq#device-lifetime">extended support</SourceLink>{' '}
      as a stopgap; the project&rsquo;s own advice is not to plan around relying on that. None of
      which makes the 7 a bad phone. It makes it a phone to buy for the price rather than for
      the years, which is exactly what a budget option is.
    </Paragraph>
    <SubHeading id="why-not-the-older-folds">Why the older foldables are not picks this year</SubHeading>
    <Paragraph>
      The original Pixel Fold (2023) is not a pick: its manufacturer support ends in June 2028,
      under eighteen months from the research date, and the advice against near-end-of-life
      devices applies doubly to a phone with a hinge. The Pixel 9 Pro Fold has a full window to
      August 2031 and is a sound device; it is not a pick only because the 10 Pro Fold carries
      the same role with a window to October 2032, and a foldable is a phone you should buy at
      the start of its life rather than the middle. If a second-hand 9 Pro Fold is what the
      budget allows, <ArticleLink to="/blog/buying-refurbished-privacy-phones">the refurbished
      checklist</ArticleLink> is the right set of questions.
    </Paragraph>
    <Paragraph>
      There is a legitimate case for the 7 generation: you need the lowest possible outlay, you
      understand the window is short, and you will replace it. That is a different purchase from
      buying a phone to keep, and we would rather you made it with the dates in front of you.
    </Paragraph>

    <SectionHeading id="the-picks" index="03">Our picks by need</SectionHeading>
    <SubHeading id="entry-level">Entry-level value: Pixel 8a</SubHeading>
    <Paragraph>
      The cheapest route into a phone with a genuinely long life ahead of it. Guaranteed updates
      until May 2031, the same seven-year commitment as the flagship of its year, in a smaller
      handset with 128GB or 256GB. If you are new to GrapheneOS and want to limit the cost of
      finding out whether it suits you, this is where we would start.
    </Paragraph>
    <SubHeading id="balanced">Balanced value: Pixel 9a</SubHeading>
    <Paragraph>
      A newer generation of the same idea, with updates until April 2032 and a modest step up in
      camera and hardware. Roughly £55 more than the 8a at the time of writing for an extra year
      of support, which is the whole point of buying a GrapheneOS phone.
    </Paragraph>
    <SubHeading id="longest-window">Longest support window: Pixel 10a</SubHeading>
    <Paragraph>
      Among the models that are not experimental, the 10a has the longest remaining guaranteed
      window of any phone we sell: March 2033. It is a mid-range handset, not a flagship, but if
      your priority is the number of years before you have to think about replacing it, nothing
      else in the catalogue comes close.
    </Paragraph>
    <SubHeading id="premium">Premium requirements: Pixel 10 Pro</SubHeading>
    <Paragraph>
      For a top-tier camera, a high-refresh display, more RAM and storage tiers up to 1TB, the
      10 Pro is the phone to beat, with updates until August 2032. The 10 and 10 Pro XL cover the
      same generation at the base and large-screen ends. Buy these for the hardware; the security
      story is the same across the generation.
    </Paragraph>
    <SubHeading id="foldable">A large foldable screen: Pixel 10 Pro Fold</SubHeading>
    <Paragraph>
      The only current-generation foldable with full support, updates until October 2032, and the
      most expensive phone we sell. It is here because a foldable is genuinely useful for some
      people, not because it protects your data any better than a 10a.
    </Paragraph>

    <WarningCallout title="About the Pixel 11 range">
      <li>On the research date GrapheneOS lists the Pixel 11, 11 Pro, 11 Pro XL and 11 Pro Fold under experimental support, with each labelled &ldquo;(experimental)&rdquo; on its releases page.</li>
      <li>We sell them, with that status shown clearly and a confirmation step before purchase. We do not recommend them for someone who needs a dependable daily phone until GrapheneOS moves them to production support.</li>
      <li>Check the <SourceLink href="https://grapheneos.org/faq#recommended-devices">current GrapheneOS recommendations</SourceLink> before buying; this will change.</li>
    </WarningCallout>

    <SectionHeading id="price-is-not-protection" index="04">More expensive does not mean more secure</SectionHeading>
    <Paragraph>
      This is worth saying plainly. A £340 10a and a £750 10 Pro Fold run the same hardened
      operating system with the same verified boot, the same permission controls and the same
      patch level on the same day. What differs is the hardware and the number of years of
      updates. Spending more buys you a better camera, a bigger screen or a fold &mdash; not
      stronger privacy. The things that actually change your security posture are keeping the
      phone updated, checking app permissions and deciding what to install.
    </Paragraph>

    <SectionHeading id="choices-by-budget" index="05">Choices by budget and use case</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Lowest sensible spend:</strong> Pixel 8a &mdash; long support at the lowest price among the phones we would recommend.</Bullet>
      <Bullet><strong className="text-text-primary">Best value over time:</strong> Pixel 10a &mdash; the longest window of any non-experimental model for a mid-range price.</Bullet>
      <Bullet><strong className="text-text-primary">Best camera and hardware:</strong> Pixel 10 Pro.</Bullet>
      <Bullet><strong className="text-text-primary">Need a foldable:</strong> Pixel 10 Pro Fold.</Bullet>
      <Bullet><strong className="text-text-primary">Budget-friendly:</strong> Pixel 7, 7 Pro or 7a, with the support end date (October 2027, or May 2028 for the 7a) in mind from day one.</Bullet>
    </ul>
    <Paragraph>
      Whatever you choose, read <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">how to verify a preinstalled GrapheneOS phone</ArticleLink>{' '}
      when it arrives, and if you are considering a second-hand handset from elsewhere, our{' '}
      <ArticleLink to="/blog/buying-refurbished-privacy-phones">refurbished buying checklist</ArticleLink>{' '}
      explains what to check. For the fuller comparison between generations, see{' '}
      <ArticleLink to="/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos">Pixel 8 vs 9 vs 10</ArticleLink>{' '}
      and <ArticleLink to="/blog/pixel-security-update-support-dates">how long your Pixel will receive updates</ArticleLink>.
      If your ceiling is under £400, <ArticleLink to="/blog/best-privacy-phones-under-400">the best privacy phones under £400</ArticleLink>{' '}
      narrows the field further.
    </Paragraph>

    <BlogPostCTA primaryLabel="Compare Available Pixel Models" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; prices checked against the live catalogue on the research date"
      versions="Catalogue prices and stock observed 15 December 2026; GrapheneOS device-lifetime table and Google Pixel update policy as published on that date"
      sources={[
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS FAQ: recommended devices and lifecycle' },
        { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel hardware specifications' },
        { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google Pixel update policy' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
      ]}
    />
  </article>
);

export default BestGrapheneOSPhones2027Post;
