import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 07 — Best privacy phones under £400.
// Budget = DELIVERED UK price (item + £10.85 standard delivery for orders up to
// £750). Prices are
// today's cheapest buyable configuration; dynamic, not guaranteed. Compares
// our GrapheneOS range, not the whole market.

const UNDER_400 = [
  ['Pixel 7a', '£229.99', '£240.84', '128GB', 'May 2028', 'Budget-friendly; the lowest price we sell'],
  ['Pixel 7', '£229.99', '£240.84', '128GB, 256GB', 'October 2027', 'Budget-friendly; compact flagship of its year'],
  ['Pixel 7 Pro', '£239.99', '£250.84', '128GB', 'October 2027', 'Budget-friendly; Pro camera and screen'],
  ['Pixel 8a', '£264.99', '£275.84', '128GB, 256GB', 'May 2031', 'Entry pick'],
  ['Pixel 8', '£254.99', '£265.84', '128GB, 256GB', 'October 2030', 'Flagship hardware of its year, lowest delivered price'],
  ['Pixel 8 Pro', '£289.99', '£300.84', '128GB to 512GB', 'October 2030', 'Pro camera and screen under budget'],
  ['Pixel 9a', '£319.99', '£330.84', '128GB, 256GB', 'April 2032', 'Longest support under £400'],
  ['Pixel 9', '£334.99', '£345.84', '128GB, 256GB', 'August 2031', 'Newer generation, compact'],
  ['Pixel 10a', '£339.99', '£350.84', '128GB, 256GB', 'March 2033', 'Best support-per-pound under £400']
];
const OVER = [
  ['Pixel 9 Pro', '£359.99', '£370.84', 'August 2031', 'Delivered under £400 at the smallest tier; higher tiers exceed it'],
  ['Pixel 10', '£409.99', '£420.84', 'August 2032', 'Over budget delivered'],
  ['Pixel 10 Pro', '£484.99', '£495.84', 'August 2032', 'Over budget']
];

const BestPrivacyPhonesUnder400Post = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A capable privacy-focused smartphone can cost less than £400. For GrapheneOS buyers the two
      things that matter most at this price are how many years of security updates the phone has
      left and the actual condition of the handset you receive &mdash; not the number on the
      spec sheet. This article compares the GrapheneOS range we sell, at today&rsquo;s prices, by
      delivered cost.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="what-budget-means" index="01">What &ldquo;under £400&rdquo; means here</SectionHeading>
    <Paragraph>
      We are counting the price you actually pay: the handset plus standard UK delivery, which is
      £10.85 by Royal Mail Special Delivery for any order up to £750 (<ArticleLink to="/shipping">shipping page</ArticleLink>).
      Prices are the cheapest configuration that can be bought today &mdash; in every case a
      Fair-grade handset in the smallest storage tier &mdash; and they move with the second-hand
      market, so treat them as a snapshot rather than a promise. Every phone listed is
      refurbished: a genuine Pixel that has been graded for cosmetic condition, had GrapheneOS
      installed, and been verified and re-locked. None is sold as new.
    </Paragraph>
    <Paragraph>
      This is a comparison of our range, not the whole privacy-phone market. If you are
      considering a phone from elsewhere, the questions in our{' '}
      <ArticleLink to="/blog/buying-refurbished-privacy-phones">refurbished buying checklist</ArticleLink>{' '}
      apply whoever the seller is.
    </Paragraph>

    <SectionHeading id="under-400" index="02">What £400 buys today</SectionHeading>
    <ComparisonTable
      caption="GrapheneOS phones with a delivered UK price under £400 on 15 December 2026, by starting price and remaining support"
      columns={['Model', 'From', 'Delivered', 'Storage', 'Updates until', 'Why']}
      rows={UNDER_400}
    />
    <Paragraph>
      The first three rows are the budget range: the cheapest handsets we sell, each with the
      same GrapheneOS installation as everything else in the table, and the shortest update
      windows. Below them, the Pixel 8 is the cheapest of the longer-window phones at £265.84
      delivered even though its &ldquo;from&rdquo; price is a few pounds below the 8a, because of how
      grades and storage tiers are priced today. Check the live page for the configuration you
      would actually buy.
    </Paragraph>
    <ComparisonTable
      caption="Models near the £400 line, for comparison"
      columns={['Model', 'From', 'Delivered', 'Updates until', 'Note']}
      rows={OVER}
    />

    <SectionHeading id="why-the-a-series" index="03">Why the 8a, 9a and 10a are the strong candidates</SectionHeading>
    <Paragraph>
      The &ldquo;a&rdquo; models are Google&rsquo;s mid-range Pixels, and for a GrapheneOS buyer on a
      budget they are the obvious place to look, for one reason: they get the same seven-year
      update commitment from launch as the flagship of their generation
      (<SourceLink href="https://support.google.com/pixelphone/answer/4457705?hl=en-GB">Google Pixel update policy</SourceLink>).
      The security story on a 10a is identical to a 10 Pro; what you give up is camera hardware,
      screen quality and finish. Since the whole point of the purchase is a phone that stays
      patched for years, the cheaper handset with the same support window is usually the better
      buy.
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Pixel 8a</strong> &mdash; the entry pick. Updates until May 2031, 128GB or 256GB, the lowest-cost way into a phone with years of support left. Camera and screen are a step down from the 8; nothing about the security is.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Pixel 9a</strong> &mdash; a newer generation for about £55 more delivered, with updates until April 2032. Better camera than the 8a.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Pixel 10a</strong> &mdash; the longest support of any non-experimental model we sell, to March 2033, still under £400 delivered. On support-per-pound this is the best phone on the page.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Pixel 8 and 8 Pro</strong> &mdash; if camera and screen matter more to you than an extra year or two of updates, the 8 Pro in particular puts flagship hardware of its year under £400.
      </Bullet>
    </ul>
    <SubHeading id="support-per-pound">Support per pound</SubHeading>
    <Paragraph>
      Dividing each delivered price by the minimum years of manufacturer support remaining gives
      a crude but clarifying figure: what each year of a fully patched phone costs.
    </Paragraph>
    <ComparisonTable
      caption="Delivered price divided by minimum years of support remaining on 15 December 2026"
      columns={['Model', 'Delivered', 'Support remaining', 'Cost per supported year']}
      rows={[
        ['Pixel 10a', '£350.84', 'About 6 years 3 months (to March 2033)', 'About £56'],
        ['Pixel 9a', '£330.84', 'About 5 years 4 months (to April 2032)', 'About £62'],
        ['Pixel 8a', '£275.84', 'About 4 years 5 months (to May 2031)', 'About £62'],
        ['Pixel 8', '£265.84', 'About 3 years 11 months (to October 2030)', 'About £68'],
        ['Pixel 9', '£345.84', 'About 4 years 9 months (to August 2031)', 'About £73'],
        ['Pixel 8 Pro', '£300.84', 'About 3 years 11 months (to October 2030)', 'About £77']
      ]}
    />
    <Paragraph>
      Treat the figure as a conversation starter, not a verdict. It assumes you keep the phone
      until the day support ends, ignores battery replacement and resale value, and says nothing
      about how pleasant the phone is to use. But it explains why the 10a is the pick of this
      page for most buyers on a strict budget: it is the only handset here where the longest
      support is also the lowest cost per year, and the £85 premium over a Pixel 8 buys two years
      and five months more patches. The Pixel 8 remains the right answer when £275 is genuinely
      the ceiling, and the 8 Pro when the camera matters more than the years. The Pixel 7 series
      is deliberately absent from this table: with under eighteen months of support left, its
      per-year figure is high by design, which is what makes it the budget option rather than
      the value one.
    </Paragraph>
    <Paragraph>
      Hardware specifications for each model are on{' '}
      <SourceLink href="https://support.google.com/pixelphone/answer/7158570?hl=en-GB">Google&rsquo;s Pixel specification pages</SourceLink>;
      compare the exact UK variant before deciding. For the full generation comparison, see{' '}
      <ArticleLink to="/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos">Pixel 8 vs 9 vs 10</ArticleLink>.
    </Paragraph>

    <WarningCallout title="The Pixel 7 series: budget-friendly, with the shortest window">
      <li>The Pixel 7a, 7 and 7 Pro are the cheapest Pixels on the market and we sell them as the budget-friendly way into GrapheneOS. Every one gets the same verified boot, hardening and app controls as a Pixel 10.</li>
      <li>Their manufacturer support ends in October 2027 for the 7 and 7 Pro, and May 2028 for the 7a. After those dates Google stops supplying the device-support code GrapheneOS needs, and the project provides only extended-support releases.</li>
      <li>They suit a first GrapheneOS phone, a tight budget, or a second handset. Decide what replaces them before the window closes.</li>
      <li>For a phone you intend to keep for years, spending £35 more for an 8a buys you three more years of patches. Both are sound buys; they answer different questions.</li>
    </WarningCallout>

    <SectionHeading id="condition-checklist" index="04">A checklist for condition and warranty</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Grade.</strong> What does Excellent, Good or Fair mean at this seller, in writing? Cosmetic condition does not affect security; it affects whether you will be happy with the phone.</Bullet>
      <Bullet><strong className="text-text-primary">Battery.</strong> Has the battery been checked? A refurbished phone with a worn battery is a worse buy than the grade suggests.</Bullet>
      <Bullet><strong className="text-text-primary">Bootloader.</strong> Confirm it is re-locked and verified boot is active. Our <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">verification guide</ArticleLink> shows you how to check any phone.</Bullet>
      <Bullet><strong className="text-text-primary">Returns.</strong> We offer 28 days (<ArticleLink to="/refunds">refund policy</ArticleLink>). If you are buying elsewhere, find out what the returns window is before you pay.</Bullet>
      <Bullet><strong className="text-text-primary">Delivery.</strong> Add it to the price before you compare. £10.85 is the difference between &ldquo;under £400&rdquo; and not.</Bullet>
    </ul>

    <SectionHeading id="already-own-a-pixel" index="05">Already own an eligible Pixel?</SectionHeading>
    <Paragraph>
      If you have a Pixel 8 or later sitting in a drawer, the cheapest privacy phone under £400 is
      the one you already own. GrapheneOS is free and the official{' '}
      <SourceLink href="https://grapheneos.org/install/web">web installer</SourceLink> will walk you
      through it; our <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">DIY-versus-professional
      guide</ArticleLink> explains the trade-offs, and our <ArticleLink to="/flash-service">installation
      service</ArticleLink> exists if you would rather not. Then put the money you saved towards
      the next phone, in five years or so, when this one finally ages out.
    </Paragraph>
    <Paragraph>
      For the fuller picture of every supported model, see{' '}
      <ArticleLink to="/blog/best-grapheneos-phones-2027">the best GrapheneOS phones to buy in 2027</ArticleLink>{' '}
      and <ArticleLink to="/blog/pixel-security-update-support-dates">how long each Pixel receives updates</ArticleLink>.
    </Paragraph>

    <BlogPostCTA primaryLabel="See Phones Under £400" secondaryLabel="Already Own a Pixel? See the Flash Service" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Dennis Opaco; prices checked against the live catalogue on the research date"
      versions="Catalogue prices, grades and stock observed 15 December 2026; Google Pixel update policy and GrapheneOS device-lifetime table as published on that date"
      sources={[
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' },
        { href: 'https://graphene-security.com/shipping', label: 'UK delivery' },
        { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Pixel specifications' },
        { href: 'https://grapheneos.org/faq#device-lifetime', label: 'GrapheneOS device lifecycle' }
      ]}
    />
  </article>
);

export default BestPrivacyPhonesUnder400Post;
