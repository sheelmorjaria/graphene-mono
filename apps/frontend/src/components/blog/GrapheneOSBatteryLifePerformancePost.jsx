import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 21 — GrapheneOS battery life and performance: what to expect.
// NO in-house benchmark has been run, so the piece is framed as "what
// affects battery life", never "our results". Every GrapheneOS statement is
// quoted from /features or /usage: location rerouting "will use more power
// ... unless you enable our opt-in network location feature"; mitigations
// "often a high performance, memory or compatibility cost"; Battery API
// reports charging at 100%. Google's battery and battery-usage pages supply
// the practical guidance. Never advise disabling updates or mitigations.

const GrapheneOSBatteryLifePerformancePost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Battery life on GrapheneOS varies with the device, its condition, signal, screen use,
      installed apps and settings. There is no reliable universal percentage advantage or
      disadvantage over stock Android, and we are not going to invent one: we have not run a
      controlled battery benchmark, so this article explains what actually affects battery life
      on a GrapheneOS phone and how you would compare two devices fairly, rather than quoting
      results we do not have.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="six-things" index="01">Six things that decide your battery life</SectionHeading>
    <Paragraph>
      Before any question about the operating system, these are the variables that dominate.
      They are the same on every phone.
    </Paragraph>
    <ComparisonTable
      caption="The main variables behind phone battery life, and what you can do about each"
      columns={['Factor', 'Why it matters', 'What you can do']}
      rows={[
        ['Battery condition', 'Batteries are consumable. Google designs Pixel batteries to keep at least 80% of initial capacity for about 800 cycles (Pixel 3 to 8 Pro and the original Fold) or about 1,000 cycles (Pixel 8a onward), after which it recommends replacement. A handset two-thirds through that life has less runtime whatever OS it runs', 'Ask for a capacity or cycle-count figure before buying refurbished; on Pixel 8a and later, Google&rsquo;s software shows these in Settings'],
        ['Screen use', 'Brightness, refresh rate and how long the display is on typically dominate the battery-usage chart', 'Settings > Battery > Battery usage > View by apps shows whether the screen is your main drain; lower brightness or refresh rate if it is'],
        ['Signal strength', 'A phone on a weak cellular or Wi-Fi signal transmits at higher power and searches more often', 'Where you can, use Wi-Fi in poor coverage areas; expect worse endurance in rural signal or a thick-walled building, on any phone'],
        ['Background workload', 'Apps that sync, poll or hold wake locks use power when you are not looking at the phone. Push notifications need a background service', 'Review per-app battery usage; keep battery optimization on for all apps, as Google recommends; restrict background use where it is not needed'],
        ['Temperature', 'Google notes that capacity decreases with temperature, charging and discharging habits and usage, and that a degraded battery has decreased ability to deliver power in extreme temperatures', 'Charge in a cool place, about 25°C, with a compatible USB-C PD or PPS charger (Google&rsquo;s own advice); avoid hot cars and direct sun while navigating'],
        ['Recent software changes', 'Google states it is normal for a Pixel battery to drain a little more than usual after a software update, and that after setup or a factory reset optimisation can take up to a few weeks to take full effect', 'Do not judge battery life in the first days after an update or a reset; measure after a couple of weeks of normal use']
      ]}
    />
    <Paragraph>
      Two of those rows come straight from Google&rsquo;s own{' '}
      <SourceLink href="https://support.google.com/pixelphone/answer/2819525">battery usage help</SourceLink>{' '}
      and <SourceLink href="https://support.google.com/pixelphone/answer/15738128?hl=en">battery
      guidance</SourceLink>; the per-app chart it describes is the single most useful diagnostic on
      any Pixel, because it tells you which of the six is actually eating yours.
    </Paragraph>

    <SectionHeading id="what-grapheneos-changes" index="02">What GrapheneOS changes, and what it does not</SectionHeading>
    <SubHeading id="google-services">Google services: fewer by default, not gone</SubHeading>
    <Paragraph>
      GrapheneOS does not ship Google services integrated into the operating system. If you do
      not install sandboxed Google Play, there is no Google Play services process running in the
      background, and the apps that depend on it are not installed either. That is a lighter
      workload than a stock phone signed in to a Google account. If you do install sandboxed
      Play and sign in, much of that workload returns, under a different privilege model:
      GrapheneOS recommends giving Play services a battery optimisation exception if you rely
      on push notifications
      (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">usage: sandboxed Google Play</SourceLink>).
      Different workloads have different energy costs. Neither supports a claim of better or
      worse battery life in general: it depends on what you install, and for most people the
      difference is smaller than the six factors above.
    </Paragraph>

    <SubHeading id="location">Location: the one place GrapheneOS itself notes a power effect</SubHeading>
    <Paragraph>
      On a stock Pixel, location requests from apps go through Google&rsquo;s geolocation service,
      which uses Google&rsquo;s network location service to provide an estimate without satellite
      reception. On GrapheneOS, those requests are rerouted by default to a reimplementation of
      the Play geolocation service on top of the standard OS service, so that apps work without
      granting Google Play any permissions. The usage guide is explicit about the cost:{' '}
      <em>&ldquo;Re-routing location to the OS geolocation service will use more power than using the
      Google Play geolocation service&rdquo;</em> unless you enable GrapheneOS&rsquo;s opt-in network
      location feature
      (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-configuration">usage: sandboxed Google Play configuration</SourceLink>).
      Separately, Wi-Fi and Bluetooth scanning for improving location detection are disabled by
      default, unlike the stock OS. If you rely heavily on location apps,{' '}
      <ArticleLink to="/blog/google-maps-on-grapheneos">as Maps users do</ArticleLink>, enabling
      the opt-in network location service at Settings &gt; Location &gt; Location services &gt; Network
      location is the trade GrapheneOS offers: Apple&rsquo;s network location service, or a
      GrapheneOS proxy to it, in exchange for a faster and less power-hungry fix. The project
      leaves that privacy-versus-power decision to you.
    </Paragraph>

    <SubHeading id="mitigations">Exploit mitigations have a cost; unsupported speed claims do not help</SubHeading>
    <Paragraph>
      GrapheneOS is candid that its hardening is not free. The features page observes that
      fundamental fixes take enormous resources to develop and that &ldquo;there&rsquo;s often a high
      performance, memory or compatibility cost to deploying them&rdquo;, which is why the project
      offers toggles so users can choose their compromises rather than having them forced on
      them (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>).
      The costs it documents are specific and small in the places it mentions them: disabling
      the persistent package-parsing cache to enforce fs-verity has &ldquo;a very small negative
      impact on boot time&rdquo;, typically under a second. The page publishes no overhead figure
      for memory tagging, and neither will we.
    </Paragraph>
    <Paragraph>
      That leaves two claims we would not make in either direction. &ldquo;GrapheneOS is faster
      because it has no Google&rdquo; is unsupported: fewer background services is a workload
      difference, not a speed measurement, and it disappears the moment you install them.
      &ldquo;Hardened means slow&rdquo; is also unsupported: the documented costs are small and
      workload-specific. Real security trade-offs exist and are chosen deliberately; anyone
      quoting a percentage in either direction without a test is guessing.
    </Paragraph>
    <WarningCallout title="If you try to measure it yourself">
      <li>GrapheneOS&rsquo;s browser hardening means the web Battery API always reports the battery as charging at 100% capacity, to block fingerprinting. A web page cannot read your real battery level, so a browser-based battery test will not work.</li>
      <li>Use the phone&rsquo;s own battery percentage, or Settings &gt; Battery, and record it yourself.</li>
    </WarningCallout>

    <SectionHeading id="fair-comparison" index="03">How to compare two phones, or two set-ups, fairly</SectionHeading>
    <Paragraph>
      The point of the controls below is that anything you do not hold constant becomes an
      alternative explanation for whatever you measure.
    </Paragraph>
    <ComparisonTable
      caption="Controls for a fair battery comparison between phones or operating-system set-ups"
      columns={['Control', 'Hold it constant by']}
      rows={[
        ['Device', 'Same model and variant. A Pixel 8 and a Pixel 9 have different batteries and different screens; comparing them tells you about the hardware, not the software'],
        ['Battery condition', 'Comparable cycle counts or capacity readings. Two handsets of the same model with different battery wear are not comparable'],
        ['Software', 'Record the OS build and version for each trial, which profiles exist, and whether sandboxed Play is present and signed in'],
        ['Display', 'Same brightness level and the same refresh rate setting, checked before each run'],
        ['Radio and signal', 'Same network, same SIM if possible, same location and time of day so signal is comparable. Wi-Fi on or off, consistently'],
        ['Apps and workload', 'The same app set, signed in to the same accounts, with the same notifications arriving. An idle phone and a phone receiving forty messages an hour are different tests'],
        ['Temperature', 'Same room, phone not in direct sunlight, not charging during the test'],
        ['Repetition', 'Run each test at least three times per configuration and report the median and the range, not the best result']
      ]}
    />
    <SubHeading id="suggested-tests">Six tests worth running</SubHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Standby:</strong> charge to a known level, leave the phone idle for eight hours, screen off, and record the percentage change.</Bullet>
      <Bullet><strong className="text-text-primary">Fixed-duration browsing:</strong> a set list of pages for a set time at fixed brightness.</Bullet>
      <Bullet><strong className="text-text-primary">Local video:</strong> the same downloaded file, airplane mode on, so nothing else runs.</Bullet>
      <Bullet><strong className="text-text-primary">Navigation simulation:</strong> a fixed route in a mapping app with the screen on. Expect this to be the heaviest test; location and screen together are the worst case.</Bullet>
      <Bullet><strong className="text-text-primary">Messaging and notifications:</strong> a fixed script of messages received and replied to over a set period.</Bullet>
      <Bullet><strong className="text-text-primary">Responsiveness:</strong> app launch times and scroll smoothness, recorded qualitatively or with a screen recording, because battery is not the only measure of performance.</Bullet>
    </ul>
    <Paragraph>
      Record battery percentage change and elapsed time for each run, and note the limits: a
      percentage point is a coarse unit, batteries of the same model differ from new, and
      temperature during the test affects the result. A one-off run tells you almost nothing;
      three runs and a range tell you something.
    </Paragraph>

    <SectionHeading id="practical-adjustments" index="04">Practical adjustments that do not cost you security</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Read Settings &gt; Battery &gt; Battery usage &gt; View by apps before changing anything. Fix the app that is actually the problem rather than the phone in general.</li>
      <li className="pl-1">Keep battery optimization on for all apps, as Google recommends, and restrict background battery use for the apps that do not need it. If you rely on push notifications through sandboxed Play, give Play services the battery optimisation exception GrapheneOS recommends, and only that.</li>
      <li className="pl-1">If location apps are your drain, enable the opt-in network location service described above, accepting the privacy trade, or deny precise location to apps that do not need it.</li>
      <li className="pl-1">Use <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink> as a switch: End session on a secondary profile at night and its apps cannot run at all, which is a cleaner saving than any per-app tweak.</li>
      <li className="pl-1">Deny the Network permission to apps that keep retrying. The GrapheneOS FAQ notes that disabling Network stops apps from &ldquo;keep trying to access the internet and draining battery&rdquo; (<ArticleLink to="/blog/grapheneos-app-permissions">permissions guide</ArticleLink>).</li>
      <li className="pl-1">Lower the screen refresh rate and brightness if the usage chart says the screen is the drain. This is the single largest saving available and costs nothing in security.</li>
      <li className="pl-1">Expect a dip after updates. The GrapheneOS updater will only install when the battery is above the warning level (15% by default) and, if you leave the default on, when the device is charging; leave those settings alone.</li>
    </ol>
    <Paragraph>
      What we will not suggest: disabling updates, turning off exploit mitigations or skipping
      the updater&rsquo;s battery guard for battery gain. Those keep the phone worth owning, and
      the savings are marginal compared with the screen.
    </Paragraph>
    <Paragraph>
      For the hardware side,{' '}
      <ArticleLink to="/blog/pixel-8-vs-pixel-9-vs-pixel-10-grapheneos">Pixel 8 vs 9 vs 10</ArticleLink>{' '}
      compares the batteries in the models we sell,{' '}
      <ArticleLink to="/blog/buying-refurbished-privacy-phones">the refurbished checklist</ArticleLink>{' '}
      explains how to assess a used battery before you buy, and{' '}
      <ArticleLink to="/blog/mobile-phone-security-myths">the security-myths article</ArticleLink>{' '}
      covers the claims people make about speed and hardening. If battery life decides it for
      you, <ArticleLink to="/products">compare the current range</ArticleLink> and ask us about
      battery condition on the specific handset.
    </Paragraph>

    <BlogPostCTA primaryLabel="Compare the Current Range" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial. No battery benchmark has been conducted by us; this article describes variables and a test design, not results. GrapheneOS statements quoted from its features and usage pages; practical guidance from Google's battery pages."
      versions="GrapheneOS features and usage guide, Google Pixel battery guidance and battery usage help; as published 15 December 2026. Add measured results only after a documented in-house test."
      sources={[
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features and mitigations' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: location and sandboxed Play' },
        { href: 'https://support.google.com/pixelphone/answer/15738128?hl=en', label: 'Google Pixel battery guidance' },
        { href: 'https://support.google.com/pixelphone/answer/2819525', label: 'Google Pixel battery usage help' }
      ]}
    />
  </article>
);

export default GrapheneOSBatteryLifePerformancePost;
