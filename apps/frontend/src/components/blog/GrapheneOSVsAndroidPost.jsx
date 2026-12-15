import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 03 — GrapheneOS vs standard Android.
// The honest comparison is GrapheneOS vs the factory software on the SAME
// Pixel. Stock Android already has real protections; GrapheneOS adds to them.
// No universal "more secure" claim — strengths and trade-offs on both sides.

const GrapheneOSVsAndroidPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      GrapheneOS is itself Android-based, rather than an entirely separate app ecosystem. The
      useful comparison is between GrapheneOS and the factory Android software on the same
      supported Pixel, because that is the only variable that actually changes. Both run the
      same Android app model; they differ in what is built in, what you can control, and how
      the operating system is hardened.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="three-things-called-android" index="01">Three different things get called &ldquo;Android&rdquo;</SectionHeading>
    <Paragraph>
      It helps to be precise, because comparisons between them are often muddled.{' '}
      <strong className="text-text-primary">AOSP</strong> is the Android Open Source Project: the
      open-source code that everything else is built on, with no Google apps or services.{' '}
      <strong className="text-text-primary">Stock Pixel Android</strong> is Google&rsquo;s
      commercial software on its own phones: AOSP plus Google Play Services, the Play Store and
      a set of Google apps, with Google-certified hardware. <strong className="text-text-primary">Android on other manufacturers&rsquo; phones</strong>{' '}
      (Samsung, Xiaomi and so on) is AOSP plus a different company&rsquo;s apps, store and
      customisation layer, with a different update record. And{' '}
      <strong className="text-text-primary">GrapheneOS</strong> is AOSP-based, runs only on Pixels,
      and ships without any Google apps or services by default. None of these is interchangeable
      with any other, and a claim that is true of a Galaxy is not automatically true of a Pixel.
    </Paragraph>

    <SectionHeading id="security-baseline" index="02">Security: a strong baseline, then hardening on top</SectionHeading>
    <Paragraph>
      The fair starting point is that modern stock Android on a Pixel is already a well-defended
      operating system. Every app runs in a sandbox so that one app cannot read another&rsquo;s
      data (<SourceLink href="https://source.android.com/docs/security/app-sandbox">AOSP: application sandbox</SourceLink>);
      apps ask for permissions at runtime (<SourceLink href="https://support.google.com/android/answer/9431959?hl=en-GB">Android app permissions</SourceLink>);
      the bootloader verifies the operating system on boot; and Pixels receive monthly security
      updates directly from Google. GrapheneOS does not replace those protections. It keeps them
      and adds to them.
    </Paragraph>
    <Paragraph>
      What GrapheneOS adds on the security side is a set of hardening measures that close whole
      classes of attacks rather than individual bugs: hardened memory allocation, more exploit
      mitigations, and a re-locked bootloader with verified boot intact so the phone will not
      boot tampered software (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>).
      On the privacy side it adds controls that stock Android does not offer, in particular a
      per-app Network toggle and a Sensors toggle so an app can be denied internet access or
      access to motion sensors altogether, not merely asked about location or camera
      (<SourceLink href="https://grapheneos.org/usage#network-and-sensors-toggle">usage: Network and Sensors toggles</SourceLink>),
      plus Storage Scopes and Contact Scopes, which let an app see only the photos or contacts
      you choose instead of the whole library.
    </Paragraph>
    <Paragraph>
      The trade-off is real in both directions. Stock Android gets you Google&rsquo;s tightly
      integrated services and the widest possible app compatibility. GrapheneOS gets you fewer
      ways for data to leave the phone and finer control over what each app can reach, at the
      cost of some apps not working and a little more setup.
    </Paragraph>

    <SectionHeading id="google-services" index="03">Google&rsquo;s services: built in, or optional and sandboxed</SectionHeading>
    <Paragraph>
      On a factory Pixel, Google Play Services is a privileged system component that is always
      present and that many apps depend on. On GrapheneOS it is not installed at all unless you
      choose to install it, and when you do it runs as an ordinary sandboxed app with no special
      system privileges &mdash; the project calls this{' '}
      <SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">sandboxed Google Play</SourceLink>.
      You decide which user profile it lives in and which apps are allowed to use it.
    </Paragraph>
    <Paragraph>
      One thing worth saying clearly: installing Google Play on GrapheneOS does not make Google
      unable to collect data. Google apps still collect what Google apps collect. What changes is
      that they can only see the data you let them see, they cannot reach across the whole system,
      and they are not there unless you put them there. If your reason for switching is to stop
      using Google services entirely, the answer is simply not to install them, and to find
      alternatives for the apps that need them.
    </Paragraph>
    <SubHeading id="where-play-lives">Where you put Play services matters</SubHeading>
    <Paragraph>
      Because sandboxed Play is an ordinary app, it is installed per profile, and that is a
      design decision rather than a detail. Install it in your main profile and every app there
      can use it. Install it only in a secondary{' '}
      <ArticleLink to="/blog/grapheneos-user-profiles">user profile</ArticleLink> and the rest of
      the phone stays clear of Google entirely, with its own apps, its own Google account if you
      sign in, and its own lock. A common arrangement for people who want Google out of their
      main space is the second: keep the owner profile free of Play and put the few apps that
      need it elsewhere, ending that profile&rsquo;s session when it is not in use. It is the single
      choice that most changes what &ldquo;de-Googled&rdquo; means in practice on a GrapheneOS phone.
    </Paragraph>

    <SectionHeading id="side-by-side" index="04">Side by side</SectionHeading>
    <ComparisonTable
      caption="GrapheneOS compared with stock Pixel Android on the same hardware"
      columns={['', 'Stock Pixel Android', 'GrapheneOS']}
      rows={[
        ['Hardware', 'Pixel', 'The same Pixel'],
        ['Core app sandbox', 'Yes', 'Yes, unchanged'],
        ['Extra hardening', 'Google baseline', 'Hardened memory, exploit mitigations, verified boot re-locked'],
        ['Google apps and services', 'Built in, privileged', 'Not installed by default; optional, sandboxed'],
        ['App stores', 'Google Play', 'F-Droid, Aurora Store, or sandboxed Play'],
        ['Per-app Network / Sensors toggle', 'No', 'Yes'],
        ['Storage and Contact Scopes', 'No', 'Yes'],
        ['Banking and certified apps', 'Widest compatibility', 'Many work; some refuse to run. Check first'],
        ['Google Wallet tap-to-pay', 'Yes', 'No (depends on device certification). Use a physical card'],
        ['Updates', 'Monthly from Google', 'Monthly from GrapheneOS, for as long as the manufacturer supports the device'],
        ['Vendor features (call screening, some Pixel camera features)', 'Full', 'Some unavailable or reduced']
      ]}
    />

    <SectionHeading id="what-you-give-up" index="05">What you give up, honestly</SectionHeading>
    <Paragraph>
      A comparison that only listed additions would be misleading. Moving a Pixel from stock
      Android to GrapheneOS costs you some things, and you should go in knowing what they are.
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Google Wallet tap-to-pay.</strong>{' '}
        Contactless payment with the phone depends on Google certifying the device, which a
        GrapheneOS phone is not. Carry a card. This is the single most common day-to-day loss
        people notice.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Some Pixel vendor features.</strong>{' '}
        Features that depend on Google&rsquo;s services &mdash; certain call-screening and
        assistant functions, some camera processing &mdash; are reduced or unavailable. The core
        camera app works; the computational extras that rely on Google are not all there.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Zero-effort app compatibility.</strong>{' '}
        On stock Android you never wonder whether an app will install. On GrapheneOS you will
        check once, set up sandboxed Play if you need it, and find that a small number of apps
        still refuse to run.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">A little of your time.</strong>{' '}
        Deciding which apps get network, sensor or storage access is a benefit, but it is a
        benefit you have to operate. Stock Android makes fewer decisions available and therefore
        asks less of you.
      </Bullet>
    </ul>
    <Paragraph>
      None of these is a security regression; GrapheneOS keeps verified boot and the app sandbox
        and adds to them. They are the price of the control, and whether that price is worth
        paying is a judgement about how you use your phone, not a fact about which operating
        system is better.
    </Paragraph>

    <SectionHeading id="concrete-examples" index="06">What the difference feels like in practice</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">An offline app that wants internet.</strong>{' '}
        On stock Android you can deny it and hope it behaves. On GrapheneOS you can revoke its
        Network access entirely, and it cannot phone home regardless of what it asks for.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Sharing one contact with an app.</strong>{' '}
        On stock Android you grant access to all your contacts or none. On GrapheneOS, Contact
        Scopes let you hand over just the one it needs.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">An app that will not run without Google Play.</strong>{' '}
        On stock Android it just works. On GrapheneOS you either install sandboxed Play in that
        profile, or you find an alternative &mdash; and a few apps, mostly banking, still will not
        run because they check for a certified device.
      </Bullet>
    </ul>
    <Paragraph>
      The permissions side of this has its own guide in{' '}
      <ArticleLink to="/blog/grapheneos-app-permissions">GrapheneOS app permissions explained</ArticleLink>,
      and if you want to keep Google-dependent apps separated from the rest of your life,{' '}
      <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink> are how that is done.
      For the app-compatibility question specifically, see{' '}
      <ArticleLink to="/blog/grapheneos-uk-banking-apps">banking apps</ArticleLink>.
    </Paragraph>

    <SectionHeading id="conclusion" index="07">So which is right for you?</SectionHeading>
    <Paragraph>
      Switching depends on three things: your priorities, whether the apps you rely on have been
      verified to work, and whether you have supported hardware. If you want the smallest change
      and the widest app compatibility, stock Android on a Pixel is a secure choice. If you want
      to minimise what leaves the phone, control each app&rsquo;s reach, and you have checked your
      must-have apps, GrapheneOS on the same Pixel gives you that without giving up the Android
      app model. If you are weighing whether the trade-offs are worth it for you personally,{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      is written for exactly that question.
    </Paragraph>

    <BlogPostCTA />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; technical claims cross-checked against grapheneos.org and source.android.com"
      versions="GrapheneOS usage guide and features pages; Android Open Source Project documentation; as published 15 December 2026"
      sources={[
        { href: 'https://source.android.com/docs/security/app-sandbox', label: 'AOSP: Application sandbox' },
        { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android app permissions' },
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' },
        { href: 'https://grapheneos.org/usage#sandboxed-google-play-installation', label: 'GrapheneOS usage: sandboxed Google Play' },
        { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet support' }
      ]}
    />
  </article>
);

export default GrapheneOSVsAndroidPost;
