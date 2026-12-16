import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 19 — How long will your Pixel receive security updates?
// The maintained table. Dates are the OEM MINIMUM from
// grapheneos.org/faq#device-lifetime (verified 15 Dec 2026), which agrees
// with Google's policy: 7 years from US availability for Pixel 8+, 5 for
// Pixel 6a/7 generation. Production status (experimental) is a separate
// column. Do not count from purchase date.

const ROWS = [
  ['Pixel 11, 11 Pro, 11 Pro XL, 11 Pro Fold', '2026', 'August 2033', 'Experimental'],
  ['Pixel 10a', '2026', 'March 2033', 'Production'],
  ['Pixel 10 Pro Fold', '2025', 'October 2032', 'Production'],
  ['Pixel 10, 10 Pro, 10 Pro XL', '2025', 'August 2032', 'Production'],
  ['Pixel 9a', '2025', 'April 2032', 'Production'],
  ['Pixel 9, 9 Pro, 9 Pro XL, 9 Pro Fold', '2024', 'August 2031', 'Production'],
  ['Pixel 8a', '2024', 'May 2031', 'Production'],
  ['Pixel 8, 8 Pro', '2023', 'October 2030', 'Production'],
  ['Pixel Fold', '2023', 'June 2028', 'Production'],
  ['Pixel 7a', '2023', 'May 2028', 'Production'],
  ['Pixel 7, 7 Pro', '2022', 'October 2027', 'Production'],
  ['Pixel 6a', '2022', 'July 2027', 'Production'],
  ['Pixel 6, 6 Pro', '2021', 'October 2026', 'Extended support only']
];

const PixelSecurityUpdateSupportDatesPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A phone&rsquo;s support period matters because an operating system cannot fully patch
      device-specific firmware and hardware components after the manufacturer stops providing
      updates. A phone may still function beyond support, but that does not make it fully secure.
      This is the single most important date to check before you buy any Pixel, and the one
      people most often do not.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="googles-policy" index="01">How Google&rsquo;s support commitment works</SectionHeading>
    <Paragraph>
      Google publishes a minimum guaranteed update period for each Pixel. For the Pixel 8
      generation onwards it is <strong className="text-text-primary">seven years starting from when
      the device first became available on the Google Store in the US</strong>, covering OS and
      security updates and, where included, Pixel Drops
      (<SourceLink href="https://support.google.com/pixelphone/answer/4457705?hl=en-GB">Google Pixel update policy</SourceLink>).
      Earlier listed generations carried five years. Two consequences follow from that wording:
      the clock starts at <em>availability</em>, not when you bought the phone, and a handset
      bought second-hand two years into its life has two years less support than a new one.
    </Paragraph>
    <Paragraph>
      GrapheneOS depends on this window completely. It builds on the firmware and device-support
      code Google ships, so it can keep a phone fully patched only for as long as Google keeps
      supplying that code. The project publishes the same dates in its own{' '}
      <SourceLink href="https://grapheneos.org/faq#device-lifetime">device-lifetime table</SourceLink>{' '}
      and is explicit that Pixels sometimes receive updates for longer than the minimum but that
      you should not plan around it.
    </Paragraph>
    <Paragraph>
      It helps to separate the two layers. GrapheneOS ships its own operating-system releases,
      built from the Android Open Source Project with the monthly Android security bulletins
      merged in, delivered through the built-in Updater app. Those updates patch the OS and the
      apps GrapheneOS maintains. What they cannot patch is everything beneath: the
      device-specific firmware and drivers that only the manufacturer produces. When Google
      stops supplying those, no operating system can fill the gap, however well maintained it is.
    </Paragraph>

    <SectionHeading id="the-table" index="02">Pixel minimum security update end dates</SectionHeading>
    <Paragraph>
      Dates are month and year only because that is the precision the sources give. The
      &ldquo;status&rdquo; column is GrapheneOS&rsquo;s own classification of the device, which is a
      separate question from how long Google supports it.
    </Paragraph>
    <ComparisonTable
      caption="Minimum guaranteed manufacturer security update end dates by Pixel model, and GrapheneOS support status, as of 15 December 2026"
      columns={['Model', 'Launched', 'Minimum updates until', 'GrapheneOS status']}
      rows={ROWS}
    />
    <WarningCallout title="Two dates that are easy to confuse">
      <li>The Pixel 11 range has a manufacturer window to August 2033, and is listed as experimental by GrapheneOS on the research date. Long support does not mean stable support today.</li>
      <li>The Pixel 6 and 6 Pro passed their October 2026 minimum in the month this article was researched. GrapheneOS provides extended-support releases for them as a stopgap, not full support.</li>
    </WarningCallout>

    <SectionHeading id="extended-support" index="03">What &ldquo;extended support&rdquo; means</SectionHeading>
    <Paragraph>
      When a Pixel passes its manufacturer end date, GrapheneOS does not simply drop it. It
      provides extended support: a reduced level of updates for devices that no longer receive
      full vendor patches. The project&rsquo;s own description is that these releases are a stopgap
      for users to transition to current-generation devices, and that older devices can be
      unsuitable for new buyers even while still technically supported.
    </Paragraph>
    <SubHeading id="full-vs-extended">Full support and extended support compared</SubHeading>
    <ComparisonTable
      caption="What changes when a Pixel moves from full to extended GrapheneOS support"
      columns={['Aspect', 'Full support', 'Extended support']}
      rows={[
        ['Android security bulletin patches', 'Merged monthly', 'A reduced subset; what can be fixed without vendor code'],
        ['Firmware and device drivers', 'Updated while Google supplies them', 'Frozen at the last release Google shipped'],
        ['GrapheneOS features and hardening', 'Developed and maintained', 'Only what works on the frozen base'],
        ['Third-party app compatibility', 'Current Android version', 'Android version falls behind; apps may raise their minimum over time'],
        ['Sensible for', 'Anyone buying today', 'Existing owners planning a replacement. Not for new buyers']
      ]}
    />
    <Paragraph>In practice, the distinction comes down to a few things worth holding in mind:</Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>The phone keeps working on the day after the end date. Nothing switches off. What changes is what can still be fixed.</Bullet>
      <Bullet>GrapheneOS continues to publish extended-support releases for as long as it judges them worthwhile, but it does not promise a date, and it recommends moving to a current-generation device.</Bullet>
      <Bullet>A newly found problem in firmware, a driver or a hardware component that Google no longer updates cannot be patched by anyone other than Google, and after the end date Google has said it will not.</Bullet>
      <Bullet>If you own one, you have time to plan a replacement. If you are buying, do not buy one.</Bullet>
    </ul>

    <SectionHeading id="check-your-own" index="04">How to check the phone in your hand</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Settings &gt; About phone shows the model. Note the exact variant (a, Pro, Fold) because the dates differ within a generation.</li>
      <li className="pl-1">Settings &gt; About phone &gt; Android version shows the Android version and the security patch level &mdash; the month of the patches the phone currently has.</li>
      <li className="pl-1">On GrapheneOS, Settings &gt; System &gt; Updater shows the OS build and whether an update is available. An app update is not an OS update; check the OS build date separately.</li>
      <li className="pl-1">Look the model up in the table above or on the GrapheneOS device-lifetime page, and check the date against today.</li>
    </ol>
    <Paragraph>
      A security patch level more than a couple of months old means the phone has not been
      taking updates, whatever its theoretical support. That is worth investigating regardless of
      the end date, and it is the first thing to check on a second-hand handset, because a
      seller&rsquo;s word about the model tells you nothing about whether updates have been applied.
    </Paragraph>

    <SectionHeading id="years-remaining" index="05">What that means for a phone bought today</SectionHeading>
    <Paragraph>
      The table above lists end dates. The more useful number when you are buying is how many
      years remain from today, because that is what you are paying for:
    </Paragraph>
    <ComparisonTable
      caption="Minimum support remaining on 15 December 2026 for selected models, counted to the manufacturer end month"
      columns={['Model', 'Minimum updates until', 'Years remaining', 'Note']}
      rows={[
        ['Pixel 11 series', 'August 2033', 'About 6 years 8 months', 'Experimental GrapheneOS support on the research date'],
        ['Pixel 10, 10 Pro, 10 Pro XL', 'August 2032', 'About 5 years 8 months', 'Production support'],
        ['Pixel 9, 9 Pro, 9 Pro XL, 9 Pro Fold', 'August 2031', 'About 4 years 8 months', 'Production support'],
        ['Pixel 8, 8 Pro', 'October 2030', 'About 3 years 10 months', 'Production support'],
        ['Pixel 7a', 'May 2028', 'About 1 year 5 months', 'Production support; our budget-friendly range, with the window stated'],
        ['Pixel 6a', 'July 2027', 'About 7 months', 'Production support; we would not recommend it for a new buyer'],
        ['Pixel 6, 6 Pro', 'October 2026', 'None', 'Extended support only']
      ]}
    />
    <Paragraph>
      Dividing the price by the minimum years of support remaining gives a crude cost per
      supported year. On our catalogue prices on the research date, the entry-level fair-condition
      128GB handsets work out at roughly £66 a year for a Pixel 8, £71 for a Pixel 9 and £72 for a
      Pixel 10, which tells you the three are closer in value than their sticker prices suggest.
      Treat the figure as a conversation starter only: it ignores battery replacement,
      maintenance, resale value and any future change to support policy, and it assumes you keep
      the phone until the day support ends, which most people do not.
    </Paragraph>
    <Paragraph>
      Our recommendation is to plan an upgrade <em>before</em> the window closes, not after.
      Decide now what you will do when your phone&rsquo;s date arrives, and if you are buying today,
      buy the longest window you can afford. The{' '}
      <ArticleLink to="/blog/best-grapheneos-phones-2027">2027 buying guide</ArticleLink>{' '}
      ranks the current models on exactly this;{' '}
      <ArticleLink to="/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos">Pixel 8 vs 9 vs 10</ArticleLink>{' '}
      shows what the extra years cost; and{' '}
      <ArticleLink to="/blog/buying-refurbished-privacy-phones">the refurbished checklist</ArticleLink>{' '}
      and <ArticleLink to="/blog/privacy-phone-buying-checklist">the buying checklist</ArticleLink>{' '}
      make the end date the first thing to verify on any second-hand handset. If a tight budget
      is pushing you towards a shorter window,{' '}
      <ArticleLink to="/blog/best-privacy-phones-under-400">what £400 buys</ArticleLink> is worth
      reading before you decide.
    </Paragraph>

    <BlogPostCTA primaryLabel="Compare Support Windows Across the Range" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; dates verified against the GrapheneOS device-lifetime table and Google's update policy on the research date"
      versions="GrapheneOS FAQ device-lifetime table and Google Pixel update policy as published 15 December 2026; catalogue prices on that date. Review monthly and after any device announcement."
      sources={[
        { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google official support policy' },
        { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS OEM lifecycle table' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
      ]}
    />
  </article>
);

export default PixelSecurityUpdateSupportDatesPost;
