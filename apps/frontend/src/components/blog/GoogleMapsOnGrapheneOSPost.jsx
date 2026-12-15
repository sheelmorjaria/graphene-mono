import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 12 — Can you use Google Maps on GrapheneOS?
// Maps can be used; account sync, background location, notifications and
// Android Auto depend on configuration. Using a Google app still involves
// Google's data practices. Android Auto = extension of the compatibility
// layer with dedicated toggles (GrapheneOS usage). Never test while driving.

const GoogleMapsOnGrapheneOSPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Google Maps can be used on GrapheneOS, but features such as account syncing, background
      location sharing, notifications and Android Auto depend on how the phone is set up. And it
      is still a Google app: using it means Google&rsquo;s own data practices apply, whatever the
      operating system underneath is doing.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="installing-maps" index="01">Three ways to get Google Maps</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Through sandboxed Google Play.</strong>{' '}
        Install Google Play in the profile you want it in
        (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">usage: sandboxed Google Play</SourceLink>),
        then install Maps from the Play Store as on any Android phone. This is the route that
        gives you the most complete app, including sign-in and synced saved places.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">From another app store.</strong>{' '}
        Maps may be available via Aurora Store without a Google account. Whether it behaves fully
        without Play Services present is something to test on the current version.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">In the browser.</strong>{' '}
        Google Maps on the web works in Vanadium. No install, no app permissions; less capable
        offline and no turn-by-turn from the lock screen.
      </Bullet>
    </ul>

    <SectionHeading id="location-permissions" index="02">Location permissions</SectionHeading>
    <Paragraph>
      Android, and GrapheneOS with it, lets you choose between <em>precise</em> and{' '}
      <em>approximate</em> location, and between <em>while using the app</em> and{' '}
      <em>all the time</em> (<SourceLink href="https://support.google.com/android/answer/9431959?hl=en-GB">Android app permissions</SourceLink>).
      For navigation you need precise location, and while-using is enough for the app to route
      you with the screen on. Background (&ldquo;all the time&rdquo;) access is only needed for
      features that work with the app closed &mdash; live sharing of your journey with someone, for
      instance. If you do not use those features, do not grant it.
    </Paragraph>
    <Paragraph>
      GrapheneOS also gives you the Network and Sensors toggles
      (<SourceLink href="https://grapheneos.org/usage#network-and-sensors-toggle">usage</SourceLink>),
      so an app like Maps can be denied sensors or connectivity entirely. That is a blunt
      instrument for a navigation app &mdash; it needs both to work &mdash; but it is there.
    </Paragraph>
    <SubHeading id="network-location">The location power trade-off, in one place</SubHeading>
    <Paragraph>
      On a stock Pixel, location requests from apps are answered by Google&rsquo;s geolocation
      service. On GrapheneOS they are rerouted by default to the project&rsquo;s own implementation
      on top of the standard OS service, so that apps get a fix without Play services holding any
      permissions. The usage guide is candid about the cost: rerouting &ldquo;will use more power
      than using the Google Play geolocation service&rdquo; unless you enable the opt-in network
      location feature, which uses Apple&rsquo;s network location service or a GrapheneOS proxy to
      it (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-configuration">usage: sandboxed Google Play configuration</SourceLink>).
      Wi-Fi and Bluetooth scanning for location are also disabled by default, unlike the stock
      OS. For anyone who navigates daily, this is the one GrapheneOS-specific setting worth
      understanding: Settings &gt; Location &gt; Location services &gt; Network location is a
      privacy-versus-battery decision the project leaves to you, and{' '}
      <ArticleLink to="/blog/grapheneos-battery-life-performance">the battery-life guide</ArticleLink>{' '}
      covers it in full.
    </Paragraph>

    <SectionHeading id="offline-maps" index="03">Offline maps, and what they do not do</SectionHeading>
    <Paragraph>
      Google Maps lets you download regions for offline use
      (<SourceLink href="https://support.google.com/maps/answer/6291838/">Google: offline maps</SourceLink>).
      Downloaded maps give you the map and driving directions without a connection, which covers
      most of a journey. What they do not give you is anything live: traffic, live transit, and
      some route modes depend on a connection. On a GrapheneOS phone with Maps installed but
      connectivity denied, offline maps are exactly what you would expect from that. Test the
      current version with connectivity off before a trip, not during it.
    </Paragraph>
    <Paragraph>Before a journey where signal will be unreliable, do these three things while you still have Wi-Fi:</Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>Download the map region for everywhere you will drive, with margin around it; a downloaded map is useless the moment you leave its edge.</Bullet>
      <Bullet>Switch on airplane mode and run the route once. If it fails, you want to know on the sofa, not at a roundabout.</Bullet>
      <Bullet>Write the postcode or address on paper or in an offline note. An app that cannot reach a server cannot search for a place name it has not already cached.</Bullet>
    </ul>

    <SectionHeading id="account-and-timeline" index="04">Your Google account and Timeline are separate from OS permissions</SectionHeading>
    <Paragraph>
      Whether Google records where you have been is decided in your Google account, not in the
      phone&rsquo;s permission settings. The Maps <strong className="text-text-primary">Timeline</strong>{' '}
      feature, if turned on, keeps a history of locations
      (<SourceLink href="https://support.google.com/maps/answer/6258979">Google: Timeline</SourceLink>);
      Google provides <SourceLink href="https://support.google.com/maps/answer/10400210?hl=en-GB">privacy controls</SourceLink>{' '}
      for it. Granting the app location permission while signed in lets it do what the account
      allows; denying it stops the app but does not delete a history that already exists. Check
      both places.
    </Paragraph>
    <WarningCallout title="Sandboxing is not the same as not sharing">
      <li>Sandboxed Play and the permission toggles limit what Google services can reach on the phone by themselves.</li>
      <li>They do not stop you sharing data with Google when you sign in and use a Google app.</li>
      <li>Turning off one setting does not remove all data shared with a networked service. Decide per app whether you want an account-based service at all.</li>
    </WarningCallout>

    <SectionHeading id="android-auto" index="05">Android Auto</SectionHeading>
    <Paragraph>
      Android Auto is not supported by default on GrapheneOS. The project documents it as{' '}
      <em>supported as an extension of the compatibility layer with dedicated toggles</em> for the
      functionality that cannot be implemented any other way
      (<SourceLink href="https://grapheneos.org/usage#android-auto">usage: Android Auto</SourceLink>),
      because it needs Play services to integrate with the car in a way the baseline does not
      allow. That means it is possible, but needs sandboxed Play installed, the specific
      permissions GrapheneOS documents, and the setup steps on that page. Vehicle and head-unit
      compatibility varies. Set it up while stationary; never test anything while driving.
    </Paragraph>

    <SectionHeading id="alternatives" index="06">Alternatives worth evaluating</SectionHeading>
    <ComparisonTable
      caption="Navigation options on a GrapheneOS phone to evaluate; not verified by us for compatibility or privacy"
      columns={['Option', 'Based on', 'Needs Google services?', 'Things to check yourself']}
      rows={[
        ['Google Maps', 'Google data', 'For full function, yes', 'Account settings, Timeline, offline coverage'],
        ['Organic Maps', 'OpenStreetMap', 'No', 'Offline downloads for your regions; routing quality where you live'],
        ['OsmAnd', 'OpenStreetMap', 'No', 'Same; more configuration, more features'],
        ['Google Maps on the web', 'Google data', 'Sign-in optional', 'Works in Vanadium; no offline turn-by-turn']
      ]}
    />
    <Paragraph>
      We are listing these as options to evaluate, not as verified recommendations. We have not
      tested their current versions, and we are not claiming one is more private than another
      beyond the obvious point that an app with no account and no network permission cannot
      report where you are. Check each app&rsquo;s own documentation before relying on it.
    </Paragraph>
    <Paragraph>
      If this is the one app holding you back from switching,{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      has the fuller checklist, and{' '}
      <ArticleLink to="/blog/grapheneos-app-permissions">GrapheneOS app permissions explained</ArticleLink>{' '}
      covers the location and sensor controls in detail.
    </Paragraph>

    <BlogPostCTA primaryLabel="Explore Phones for Everyday Navigation" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; Android Auto and permission facts from grapheneos.org; Maps features from Google support pages. Not tested by us."
      versions="GrapheneOS usage page, Google Maps offline/privacy/Timeline support pages, Android permissions documentation; as published 15 December 2026"
      sources={[
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: sandboxed Play, location and Android Auto' },
        { href: 'https://support.google.com/maps/answer/6291838/', label: 'Google offline maps' },
        { href: 'https://support.google.com/maps/answer/10400210?hl=en-GB', label: 'Google Maps privacy controls' },
        { href: 'https://support.google.com/maps/answer/6258979', label: 'Google Maps Timeline' },
        { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android app permissions' }
      ]}
    />
  </article>
);

export default GoogleMapsOnGrapheneOSPost;
