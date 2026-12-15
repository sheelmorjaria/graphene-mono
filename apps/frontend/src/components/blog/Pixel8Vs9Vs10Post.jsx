import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 08 — Pixel 8 vs Pixel 9 vs Pixel 10 for GrapheneOS.
// Base models only. Support dates from the GrapheneOS device-lifetime table;
// prices from today's catalogue. Hardware figures per Google's specification
// pages (confirm the exact UK variant before republishing). The security
// story is identical across the three; differences are hardware, support
// remaining, condition and price.

const Pixel8Vs9Vs10Post = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      All three base Pixel generations are compelling GrapheneOS choices. The main differences
      are remaining support, hardware, handset condition and price &mdash; not three completely
      different privacy operating systems. On security they are the same phone wearing different
      bodies; the decision is really about how long you want it to last and what you want the
      camera and screen to be like in the meantime.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="same-os" index="01">Same operating system, same security</SectionHeading>
    <Paragraph>
      A Pixel 8, a Pixel 9 and a Pixel 10 running GrapheneOS have the same hardened operating
      system, the same verified boot, the same permission controls and the same monthly security
      updates on the same day (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>).
      None is &ldquo;more private&rdquo; than another. What differs is how long each will keep receiving
      those updates, which is set by Google&rsquo;s commitment to supply device-support code for the
      handset. All three carry a seven-year commitment from launch
      (<SourceLink href="https://support.google.com/pixelphone/answer/4457705?hl=en-GB">Google Pixel update policy</SourceLink>),
      so the question is simply which launch year you are buying into.
    </Paragraph>

    <SectionHeading id="support" index="02">The support clock is the biggest difference</SectionHeading>
    <ComparisonTable
      caption="Remaining manufacturer support for the Pixel 8, 9 and 10, from the GrapheneOS device-lifetime table"
      columns={['Model', 'Launched', 'Minimum security updates until', 'Years remaining from December 2026']}
      rows={[
        ['Pixel 8', '2023', 'October 2030', 'About 3 years 10 months'],
        ['Pixel 9', '2024', 'August 2031', 'About 4 years 8 months'],
        ['Pixel 10', '2025', 'August 2032', 'About 5 years 8 months']
      ]}
    />
    <Paragraph>
      Those dates are the manufacturer&rsquo;s minimum guarantee
      (<SourceLink href="https://grapheneos.org/faq#device-lifetime">GrapheneOS device lifetime</SourceLink>).
      Pixels sometimes receive updates for longer, but the project is explicit that you should
      not plan around it. Once the window closes, GrapheneOS moves the phone to extended support
      as a stopgap; it is not a substitute for a supported device. If you intend to keep a phone
      until it drops, buy the newest generation you can afford.
    </Paragraph>

    <SectionHeading id="hardware" index="03">Hardware differences</SectionHeading>
    <Paragraph>
      Figures below are from Google&rsquo;s specification pages for the UK models; confirm the
      exact variant before you buy, as specifications occasionally differ by region
      (<SourceLink href="https://support.google.com/pixelphone/answer/7158570?hl=en-GB">Pixel specifications</SourceLink>).
    </Paragraph>
    <ComparisonTable
      caption="Pixel 8, 9 and 10 base-model hardware compared"
      columns={['', 'Pixel 8', 'Pixel 9', 'Pixel 10']}
      rows={[
        ['Processor', 'Google Tensor G3', 'Google Tensor G4', 'Google Tensor G5'],
        ['Security coprocessor', 'Titan M2', 'Titan M2', 'Titan M2'],
        ['RAM', '8 GB', '12 GB', '12 GB'],
        ['Display', '6.2-inch OLED, 120 Hz', '6.3-inch OLED, 120 Hz', '6.3-inch OLED, 120 Hz'],
        ['Storage tiers', '128GB, 256GB', '128GB, 256GB', '128GB, 256GB'],
        ['Rear cameras', 'Dual: 50 MP wide, 12 MP ultrawide', 'Dual: 50 MP wide, 48 MP ultrawide', 'Dual wide and ultrawide; see spec sheet'],
        ['Charging', 'Wired and wireless', 'Wired and wireless', 'Wired and wireless'],
        ['Security-relevant hardware', 'Verified boot, hardware attestation, Titan M2', 'Same', 'Same']
      ]}
    />
    <Paragraph>
      On hardware security, each generation keeps the features GrapheneOS relies on &mdash; verified
      boot with keys burned into the processor, rollback protection, hardware attestation and the
      Titan security chip. Later generations refine the implementation; none of them is immune to
      exploitation, and the honest summary is &ldquo;the same protections, with incremental
      improvements&rdquo;. Some Pixel software features you may have seen advertised are stock-Android
      exclusives that depend on Google services and are not present on GrapheneOS; that is a
      software difference, not a hardware one, and it is true of all three.
    </Paragraph>

    <SectionHeading id="price" index="04">Price today, and value over time</SectionHeading>
    <ComparisonTable
      caption="Today's starting catalogue prices and an indicative cost per remaining supported year"
      columns={['Model', 'From (smallest tier, Good grade)', 'Years of support remaining', 'Indicative cost per supported year']}
      rows={[
        ['Pixel 8', '£254.99', '3.8', 'About £67'],
        ['Pixel 9', '£334.99', '4.7', 'About £71'],
        ['Pixel 10', '£409.99', '5.7', 'About £72']
      ]}
    />
    <Paragraph>
      Prices are the cheapest buyable configuration observed on 15 December 2026 and move
      constantly; compare equivalent grades and storage before drawing conclusions. The
      cost-per-year column is a rough way of thinking about value, not a recommendation: it
      divides today&rsquo;s price by the remaining support from the publication month, not from the
      phone&rsquo;s manufacture. On that measure the three are close, which tells you something
      useful: the 8 is not dramatically better value than the 10 once you account for the two
      extra years you get. Choose on how long you want to keep it and what you want the hardware
      to be.
    </Paragraph>

    <SectionHeading id="everyday" index="05">What you would actually notice between them</SectionHeading>
    <Paragraph>
      Specification tables only go so far. Setting aside the numbers, these are the differences
      a person moving between the three would perceive:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Screen.</strong>{' '}
        All three are OLED at 120 Hz. The 9 and 10 are a fraction larger and noticeably brighter
        outdoors than the 8. If you use the phone in sunlight a lot, that is a real difference.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Memory.</strong>{' '}
        The 9 and 10 have 12 GB of RAM against the 8&rsquo;s 8 GB. On GrapheneOS that shows up as
        keeping more apps in memory when you switch between them, and in how the phone copes
        years from now as apps grow. It is a durability argument for the newer two.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Camera.</strong>{' '}
        The 9 and 10 have a much better ultrawide lens than the 8. Main-camera differences are
        smaller. Note that some of Google&rsquo;s advertised computational photography relies on
        Google services and is reduced on GrapheneOS, so you are comparing hardware more than
        processed results.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Processor.</strong>{' '}
        Each generation is faster and more efficient than the last. For messaging, browsing,
        maps and photography none of them feels slow. The 10 runs noticeably cooler under
        sustained load than the 8.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">What you will not notice.</strong>{' '}
        Security. The lock screen, the permissions prompts, the update prompt, the Auditor result
        &mdash; all identical across the three.
      </Bullet>
    </ul>

    <SectionHeading id="which-variant" index="06">Storage, grade and which variant to pick</SectionHeading>
    <Paragraph>
      All three base models come in 128GB and 256GB. GrapheneOS itself takes up little space, so
      128GB is workable if you keep photos in a service you trust or offload them; 256GB is the
      safer choice if you shoot a lot of video or want the phone to feel roomy in year four.
      Grade is cosmetic: a Good-grade 10 with a re-locked bootloader is exactly as secure as an
      Excellent one, and considerably cheaper. Check the battery has been tested whichever grade
      you buy, and read the <ArticleLink to="/blog/buying-refurbished-privacy-phones">refurbished
      buying checklist</ArticleLink> before deciding. For the full range including Pro, Fold and
      a-series models, see <ArticleLink to="/blog/best-grapheneos-phones-2027">the 2027 buying guide</ArticleLink>.
    </Paragraph>

    <SubHeading id="battery-generation">One difference inside the case: the battery&rsquo;s design life</SubHeading>
    <Paragraph>
      Google publishes a design target for each battery: the Pixel 8 and 8 Pro, like every Pixel
      from the 3 to the 8 Pro and the original Fold, are designed to keep at least 80% of their
      initial capacity for about 800 charge cycles; the Pixel 8a onward are designed for about
      1,000 cycles, after which Google recommends replacement
      (<SourceLink href="https://support.google.com/pixelphone/answer/15738128?hl=en">Google: battery capacity and health</SourceLink>).
      On a refurbished handset that has already lived part of its life, the 8 and 8 Pro start
      with both a shorter runway and a year less support, which is one more reason the 8a at
      £10 more than the 8 is often the better buy, and the 9 or 10 the better one still.
    </Paragraph>
    <SectionHeading id="recommendations" index="07">Which one, for whom</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Lowest price, comfortable with 2030:</strong> Pixel 8. The same GrapheneOS security as the others, with under four years of updates left.</Bullet>
      <Bullet><strong className="text-text-primary">The middle choice:</strong> Pixel 9. A year more support than the 8, 12 GB of RAM, a better ultrawide camera, for about £80 more.</Bullet>
      <Bullet><strong className="text-text-primary">Keep it the longest:</strong> Pixel 10. Nearly six years of support from today and the newest hardware. Over £400 delivered, which is the only reason it is not the default answer.</Bullet>
      <Bullet><strong className="text-text-primary">Battery and camera are the priority:</strong> look at the Pro models of each generation rather than the base; this article compares base models only.</Bullet>
    </ul>

    <SectionHeading id="already-own-one" index="08">Already own a supported Pixel? Is upgrading worth it?</SectionHeading>
    <Paragraph>
      If you own a healthy, fully supported Pixel, moving to a newer generation does not improve
      your security. Your phone receives the same GrapheneOS updates as a brand-new one until its
      manufacturer window closes. Upgrade when the support clock, the hardware or the battery
      forces you to &mdash; not before. For the question of how the three compare in day-to-day
      use and battery, see <ArticleLink to="/blog/grapheneos-battery-life-performance">GrapheneOS battery life and performance</ArticleLink>,
      and for the a-series alternatives at lower prices,{' '}
      <ArticleLink to="/blog/best-privacy-phones-under-400">the best privacy phones under £400</ArticleLink>.
    </Paragraph>

    <BlogPostCTA primaryLabel="Compare Current Prices and Configurations" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; support dates from the GrapheneOS device-lifetime table, prices from the live catalogue"
      versions="Catalogue prices observed 15 December 2026; Google Pixel specification and update-policy pages and the GrapheneOS device-lifetime table as published on that date. No devices were benchmarked."
      sources={[
        { href: 'https://support.google.com/pixelphone/answer/7158570?hl=en-GB', label: 'Google Pixel hardware specs' },
        { href: 'https://store.google.com/gb/product/pixel_10_specs?hl=en-GB', label: 'Google Pixel 10 specs' },
        { href: 'https://support.google.com/pixelphone/answer/4457705?hl=en-GB', label: 'Google update policy' }, { href: 'https://support.google.com/pixelphone/answer/15738128?hl=en', label: 'Google Pixel battery capacity and health' },
        { href: 'https://graphene-security.com/products', label: 'Graphene Security catalogue' }
      ]}
    />
  </article>
);

export default Pixel8Vs9Vs10Post;
