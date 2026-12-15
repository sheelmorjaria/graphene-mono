import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 11 — Is a de-Googled phone right for you?
// Define de-Googled carefully. Not anonymous. Decision matrix, limitations
// (carrier, Wi-Fi, websites, apps still gather), trial before selling the old
// phone.

const IsADegoogledPhoneRightForYouPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      A de-Googled phone can reduce your reliance on Google services, but it is not
      automatically anonymous or free from all tracking. The right choice depends on the apps,
      accounts and conveniences you want to keep, and the only reliable way to find out is to
      check each one before you commit.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="what-degoogled-means" index="01">What &ldquo;de-Googled&rdquo; actually means</SectionHeading>
    <Paragraph>
      A de-Googled phone is one that does not have Google Play Services and Google&rsquo;s app suite
      built into the operating system by default. On a GrapheneOS phone that is the starting
      state: no Google account, no Play Store, no Google telemetry running out of the box
      (<SourceLink href="https://grapheneos.org/features">GrapheneOS features</SourceLink>). It
      does <em>not</em> mean Google can never appear on the phone. You can install Google apps if
      you decide you want them, and if you do they run as ordinary sandboxed apps rather than as
      privileged parts of the system (<SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">usage: sandboxed Google Play</SourceLink>).
    </Paragraph>
    <Paragraph>
      That distinction &mdash; optional and sandboxed versus built in and privileged &mdash; is the
      honest core of the idea. It is about who decides what is on your phone, and what each app
      is allowed to reach. It is not a promise of invisibility.
    </Paragraph>

    <SectionHeading id="three-practical-setups" index="02">Three practical ways to set one up</SectionHeading>
    <ComparisonTable
      caption="Three ways to configure a GrapheneOS phone, from fewest to most Google services"
      columns={['Set-up', 'What it involves', 'What you give up', 'Suits']}
      rows={[
        ['No Google at all', 'Apps from F-Droid and Aurora Store; no Play Services anywhere', 'Anything that depends on Play Services; push notifications from many apps', 'People whose must-have apps are all available without Google'],
        ['Sandboxed Play only where needed', 'Play Services installed as a sandboxed app in a profile, limited to the apps that need it', 'Little; Google apps in that profile can still collect what you share with them', 'Most people who want to keep a few Google-dependent apps'],
        ['Sandboxed Play everywhere', 'Play Services installed broadly; close to a stock phone with better permission controls', 'Many of the privacy gains; still no tap-to-pay', 'People who mainly want the permission toggles']
      ]}
    />
    <Paragraph>
      One point the briefest summary often misses: Google Play Services in a profile is not
      system-privileged, but it still receives whatever data the apps using it share. Sandboxing
      limits what it can reach on its own; it does not stop you handing data to it. Decide per
      app which profile it belongs in, and keep the Google-dependent apps together rather than
      spread across everything you use.
    </Paragraph>

    <SectionHeading id="everyday-use-cases" index="03">Everyday use, honestly</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Calls, texts, browsing, email:</strong> work as on any Android phone. No Google account needed.</Bullet>
      <Bullet><strong className="text-text-primary">Navigation:</strong> offline map apps work well; Google Maps is usable with configuration. See <ArticleLink to="/blog/google-maps-on-grapheneos">Can you use Google Maps on GrapheneOS?</ArticleLink>.</Bullet>
      <Bullet><strong className="text-text-primary">Banking:</strong> some apps work, some do not. Read <ArticleLink to="/blog/grapheneos-uk-banking-apps">the banking-app guide</ArticleLink> before anything else.</Bullet>
      <Bullet><strong className="text-text-primary">Messaging:</strong> Signal works without Google services; WhatsApp generally works, with notification caveats (<ArticleLink to="/blog/whatsapp-on-grapheneos">guide</ArticleLink>).</Bullet>
      <Bullet><strong className="text-text-primary">Wearables:</strong> a Galaxy Watch or Apple Watch will not pair. A Wear OS watch depends on Google services and needs sandboxed Play with specific permissions; test before relying on it.</Bullet>
      <Bullet><strong className="text-text-primary">In-car integration:</strong> Android Auto is supported as an extension of the compatibility layer with dedicated toggles, not by default (<SourceLink href="https://grapheneos.org/usage#android-auto">usage: Android Auto</SourceLink>).</Bullet>
      <Bullet><strong className="text-text-primary">Contactless payment:</strong> not available. Google Wallet depends on device certification a GrapheneOS phone does not have (<SourceLink href="https://support.google.com/wallet/answer/12200245">Google Wallet support</SourceLink>). Carry a card.</Bullet>
    </ul>

    <SectionHeading id="limitations" index="04">What it does not do</SectionHeading>
    <Paragraph>
      Your mobile carrier still knows which tower your phone is using. Every Wi-Fi network you
      join can see your device and when you joined it. Every website you visit can fingerprint
      your browser to some degree, and every app you install can collect whatever you let it.
      Permission settings reduce what apps can reach; they do not guarantee anonymity, and no
      operating system does. GrapheneOS makes meaningful improvements to network privacy &mdash;
      for example, it stops the phone from scanning for Wi-Fi networks in the usual way and lets
      you disable cellular features that would otherwise connect to carrier servers
      (<SourceLink href="https://grapheneos.org/faq#cellular-network-privacy">FAQ: cellular and network privacy</SourceLink>) &mdash;
      but these are reductions, not a cloak.
    </Paragraph>

    <SectionHeading id="decision-matrix" index="05">So is it right for you?</SectionHeading>
    <ComparisonTable
      caption="A decision matrix for whether a de-Googled GrapheneOS phone fits your situation"
      columns={['If this is true…', '…then']}
      rows={[
        ['An app you cannot do without will not run (and you have confirmed this)', 'Stay on stock Android. The trade-off is not worth it for you.'],
        ['You need tap-to-pay from the phone', 'Stay on stock Android, or accept carrying a card.'],
        ['Your must-have apps work, and you are willing to configure things once', 'GrapheneOS is likely a good fit.'],
        ['You mainly want to stop Google having everything by default, but keep a few Google apps', 'GrapheneOS with sandboxed Play in a limited profile is built for exactly this.'],
        ['You want the permission toggles and hardening but otherwise the same phone', 'GrapheneOS with Play installed broadly. Still no tap-to-pay.'],
        ['You have a supported Pixel available to try', 'Try it before deciding anything. See below.']
      ]}
    />

    <SectionHeading id="trial-first" index="06">Try it before you sell your old phone</SectionHeading>
    <Paragraph>
      If you have access to a supported Pixel, the most reliable test is to run GrapheneOS on
      it for two weeks while your current phone stays in service. Here is the checklist. Tick
      each line only when you have done it on the GrapheneOS phone itself, not when you expect
      it to work.
    </Paragraph>
    <ComparisonTable
      caption="An everyday-app checklist to complete on a GrapheneOS phone before deciding to switch"
      columns={['Check', 'What to do', 'Notes']}
      rows={[
        ['Calls and texts', 'Make and receive a call and an SMS on your own SIM', 'Both directions, not just one'],
        ['Mobile data', 'Browse on cellular with Wi-Fi off', 'Check 5G/LTE and that it reconnects after losing signal'],
        ['Email', 'Add your account and send and receive', 'Worked for us without Google services'],
        ['Password manager', 'Open your vault and unlock it', 'Do this before anything else; you need it to log in elsewhere'],
        ['Two-factor authenticator', 'Confirm your tokens are on the new phone', 'Not every authenticator transfers tokens. Do this before wiping anything'],
        ['Banking apps', 'Log in, pay an existing payee, set up a new payee, receive a code', 'Each step separately'],
        ['Messaging', 'Send and receive on the apps your contacts actually use', 'Leave idle for hours and check notifications arrive'],
        ['Navigation', 'Download an offline map and complete a journey', 'Test in an area you do not know'],
        ['Camera and photos', 'Take photos, back them up somewhere you control', 'Decide where they live without Google Photos'],
        ['Music and podcasts', 'Install and play from a non-Google source if you want to avoid Google', 'Many work without Play Services'],
        ['Contactless payment', 'Accept that it will not work, or decide to carry a card', 'Not fixable'],
        ['Wearable', 'Pair your watch if you have one', 'May need sandboxed Play; test fully'],
        ['Car', 'Connect Android Auto if you use it', 'Needs the compatibility extension toggles; never test while driving']
      ]}
    />
    <Paragraph>
      Do not erase or sell the old one until every line is ticked. Our{' '}
      <ArticleLink to="/blog/grapheneos-diy-vs-professional-installation">DIY-versus-professional
      guide</ArticleLink> covers getting the operating system onto the phone;{' '}
      <ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">the verification guide</ArticleLink>{' '}
      covers checking it; and the{' '}
      <ArticleLink to="/blog/grapheneos-app-permissions">permissions guide</ArticleLink> covers
      the settings you will want to make once it is running.
    </Paragraph>

    <BlogPostCTA primaryLabel="Browse Supported GrapheneOS Phones" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; claims cross-checked against the GrapheneOS features, usage and FAQ pages"
      versions="GrapheneOS features, usage (sandboxed Play, Android Auto) and FAQ (cellular and network privacy); Google Wallet support page; as published 15 December 2026"
      sources={[
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage and optional Play' },
        { href: 'https://grapheneos.org/faq#cellular-network-privacy', label: 'GrapheneOS FAQ on cellular and network privacy' },
        { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet documentation' }
      ]}
    />
  </article>
);

export default IsADegoogledPhoneRightForYouPost;
