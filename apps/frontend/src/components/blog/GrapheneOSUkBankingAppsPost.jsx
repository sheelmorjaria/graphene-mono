import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 05 — UK banking apps on GrapheneOS.
// The table is a snapshot of the COMMUNITY-MAINTAINED PrivSec list (UK section)
// retrieved 15 December 2026 — explicitly reports, not verified policy, and
// not our own testing. Status wording is deliberately not "working".

const REPORTS = [
  ['Monzo', 'Monzo Bank - Mobile Banking', 'Listed, no caveat'],
  ['Starling Bank', 'Starling Bank - Mobile Banking', 'Listed, no caveat'],
  ['Nationwide', 'Nationwide Banking App', 'Listed, no caveat'],
  ['NatWest', 'NatWest Mobile Banking', 'Listed, no caveat'],
  ['Santander', 'Santander Mobile Banking', 'Listed, no caveat'],
  ['first direct', 'first direct', 'Listed, no caveat'],
  ['Chase UK', 'Chase UK', 'Listed, no caveat'],
  ['TSB', 'TSB Mobile Banking / TSB Business Mobile', 'Listed, no caveat'],
  ['Barclays', 'Barclays', 'Owner profile only'],
  ['Barclaycard', 'Barclaycard', 'Owner profile only'],
  ['HSBC UK', 'HSBC UK Mobile Banking', 'Owner profile only; dislikes a non-default keyboard'],
  ['Zopa', 'Zopa Bank', 'Conflicting reports'],
  ['Lloyds', 'Lloyds Bank Mobile Banking', 'Struck through (reported not working)'],
  ['Halifax', 'Halifax Mobile Banking', 'Struck through (reported not working)'],
  ['Bank of Scotland', 'Bank of Scotland Mobile App', 'Struck through (reported not working)'],
  ['MBNA', 'MBNA Mobile App', 'Struck through (reported not working)'],
  ['Mettle', 'Mettle business bank account', 'Struck through (reported not working)'],
  ['Tide', 'Tide Business Current Account', 'Struck through (reported not working)']
];

const GrapheneOSUkBankingAppsPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Some UK banking apps work on GrapheneOS, often with sandboxed Google Play installed, but
      others reject alternative operating systems or only run in the owner profile. There is no
      single answer for &ldquo;UK banking&rdquo;: it depends on the bank, the app version and how
      your phone is set up. Check your particular bank before you switch, and test the things
      you actually rely on &mdash; paying someone new, receiving a code, logging in with your
      fingerprint &mdash; not just whether the app opens.
    </Paragraph>

    <RetailerDisclosure />

    <WarningCallout title="What this article is, and is not">
      <li>The table below is a dated snapshot of a community-maintained list of user reports. It is not our own testing and it is not any bank&rsquo;s published policy.</li>
      <li>App updates and bank-side changes move things in both directions. A bank listed today may stop working next month, and the reverse.</li>
      <li>We have not marked anything as &ldquo;working&rdquo;. We have recorded what the reports say.</li>
      <li>Never share your banking credentials with anyone, including us, and do not try to bypass your bank&rsquo;s security checks.</li>
    </WarningCallout>

    <SectionHeading id="why-banking-apps-are-different" index="01">Why banking apps are harder than other apps</SectionHeading>
    <Paragraph>
      GrapheneOS&rsquo;s own documentation is candid about this. Banking apps are &ldquo;a particularly
      problematic class of apps&rdquo;: some work with any configuration, but most depend heavily on
      Google Play services, and for many of them installing{' '}
      <SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">sandboxed Google Play</SourceLink>{' '}
      in the same profile is enough. Beyond that, banks add their own anti-tampering checks, and
      increasingly ask Google whether the device is certified
      (<SourceLink href="https://grapheneos.org/usage#banking-apps">GrapheneOS usage: banking apps</SourceLink>).
    </Paragraph>
    <Paragraph>
      That last point is the one that cannot be worked around. Google&rsquo;s{' '}
      <SourceLink href="https://developer.android.com/google/play/integrity/verdicts">Play Integrity</SourceLink>{' '}
      API lets an app request a verdict on the device. The verdict <code className="font-mono text-sm">MEETS_DEVICE_INTEGRITY</code>{' '}
      means &ldquo;a genuine and certified Android device&rdquo; with a locked bootloader running a
      certified manufacturer image. A GrapheneOS phone is genuine hardware with a locked
      bootloader, but it is not a certified Google image, so an app that insists on that verdict
      will refuse. GrapheneOS does not attempt to spoof the result, because doing so would be
      fragile and would break every time either side changed something.
    </Paragraph>
    <Paragraph>
      One practical tip from the documentation: some banking apps trip over their own anti-analysis
      code if the &ldquo;Native code debugging&rdquo; toggle has been turned off. It is on by default;
      if you have disabled it under Settings &gt; Security &amp; privacy &gt; Exploit protection
      and an app misbehaves, turn it back on before concluding the app will not work.
    </Paragraph>

    <SubHeading id="play-services-in-plain-language">Play Services and device checks in plain language</SubHeading>
    <Paragraph>
      Two separate things trip people up. The first is <strong className="text-text-primary">Google Play Services</strong>:
      a component that sits behind a large share of Android apps and quietly handles sign-in,
      push notifications, location and payments. On a factory Pixel it is always there. On
      GrapheneOS it is not, unless you add it. Many banking apps assume it exists and will not
      get past the splash screen without it, so the first thing to try is installing sandboxed
      Google Play in the same profile as the app. That is a supported GrapheneOS feature, not a
      hack, and it runs with no special privileges.
    </Paragraph>
    <Paragraph>
      The second is the <strong className="text-text-primary">device check</strong>. When an app
      starts it can ask Google &ldquo;is this a certified device running an untampered
      manufacturer image?&rdquo;. Google&rsquo;s Play Integrity service answers. On a stock Pixel the
      answer is yes. On a GrapheneOS phone the honest answer is &ldquo;genuine hardware, locked
      bootloader, but not a Google-certified image&rdquo;, and an app that requires a yes will
      stop there. You will sometimes see older guides refer to this by the name of Google&rsquo;s
      previous system, SafetyNet; that has been retired and the current API is Play Integrity. The
      terminology has changed; the situation has not. GrapheneOS will not pretend to be a
      certified device, so this is a genuine limit of what a GrapheneOS phone can do, not a bug
      that a setting will fix.
    </Paragraph>

    <SectionHeading id="what-working-means" index="02">&ldquo;Works&rdquo; means several different things</SectionHeading>
    <Paragraph>
      Before any table is useful, separate the questions. An app can install and open, then fail at
      any of these later steps:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Installation</strong> &mdash; whether it can be installed at all, and from where.</Bullet>
      <Bullet><strong className="text-text-primary">Login</strong> &mdash; including biometric login, which some apps gate.</Bullet>
      <Bullet><strong className="text-text-primary">Everyday transactions</strong> &mdash; checking a balance is not the same as making a payment.</Bullet>
      <Bullet><strong className="text-text-primary">Setting up a new payee</strong> &mdash; often the most tightly controlled action, and the one you least want to discover is broken.</Bullet>
      <Bullet><strong className="text-text-primary">Push notifications</strong> &mdash; many apps route these through Google&rsquo;s services; without Play in the profile they may not arrive.</Bullet>
      <Bullet><strong className="text-text-primary">Contactless payment</strong> &mdash; a separate question from the app. Google Wallet tap-to-pay depends on the same certification and is not available on GrapheneOS (<SourceLink href="https://support.google.com/wallet/answer/12200245">Google Wallet support</SourceLink>). Carry a card.</Bullet>
    </ul>
    <Paragraph>
      When you test, test each of these separately and write down what you find, with the date
      and the app version. That record is worth more to you than any list on the internet.
    </Paragraph>

    <SectionHeading id="user-profiles" index="03">Why &ldquo;owner profile only&rdquo; matters</SectionHeading>
    <Paragraph>
      Several apps, Barclays and HSBC UK among them, are reported to run only in the{' '}
      <strong className="text-text-primary">owner profile</strong> &mdash; the main user account on the
      phone. If you were planning to keep Google-dependent apps confined to a separate profile and
      your banking app out of it, that plan may not work for these banks. Profiles are explained
      properly in <ArticleLink to="/blog/grapheneos-user-profiles">GrapheneOS user profiles explained</ArticleLink>;
      for now, know that the profile your banking app lives in can be the deciding factor.
    </Paragraph>

    <SectionHeading id="the-reports" index="04">What the community reports say (15 December 2026)</SectionHeading>
    <Paragraph>
      The most complete public record is the community-maintained list on PrivSec
      (<SourceLink href="https://privsec.dev/posts/android/banking-applications-compatibility-with-grapheneos/">international app reports</SourceLink>).
      We retrieved its United Kingdom section on 15 December 2026 and reproduced it below without
      interpretation. &ldquo;Listed&rdquo; means the entry appears without a strike-through; the list
      does not test anything itself. &ldquo;Struck through&rdquo; is how the list marks apps users
      have reported as not working.
    </Paragraph>
    <ComparisonTable
      caption="Snapshot of the PrivSec community list, UK section, retrieved 15 December 2026 — user reports, not verified compatibility"
      columns={['Bank', 'App as listed', 'Status on the list']}
      rows={REPORTS}
    />
    <Paragraph>
      Other UK entries were listed on the same date, including Metro Bank, Kroo, The Co-operative
      Bank, Virgin Money, Royal Bank of Scotland, Ulster Bank NI, Tesco Bank, Coventry Building
      Society, Atom bank and American Express UK. Several investing and savings apps (Trading 212,
      Freetrade, Moneybox, InvestEngine, Chip, Marcus, Raisin) were also listed. We have kept the
      table to the banks people ask us about most.
    </Paragraph>

    <SectionHeading id="how-to-test-yours" index="05">How to test your own apps before you rely on them</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Keep your existing phone until every must-have app has been tested on the new one.</li>
      <li className="pl-1">Install the app from the official Play listing (with sandboxed Play) or the bank&rsquo;s own download page. Never install a banking app from an unknown source.</li>
      <li className="pl-1">Log in, then test a real payment to a payee you already have, set up a new payee, request a code, and check push notifications arrive.</li>
      <li className="pl-1">If an app fails, try it in the owner profile, with sandboxed Play installed in that profile, and with Native code debugging left on.</li>
      <li className="pl-1">Record the app version and date. Re-test after any major app or operating system update.</li>
    </ol>
    <Paragraph>
      If your bank refuses to work, you have options that do not involve giving up: most UK banks
      offer browser banking that works in GrapheneOS&rsquo;s Vanadium browser, and you can keep
      your existing phone for that one app while using the GrapheneOS phone for everything else.
      Ask your bank directly, too &mdash; they would rather hear from a customer than lose one.
    </Paragraph>
    <SubHeading id="if-your-bank-is-not-listed">If your bank is not on the list, or the list disagrees with your phone</SubHeading>
    <Paragraph>
      Treat a missing entry as unknown, not as a failure. Lists lag apps: a bank ships an update
      that drops a Play Integrity check, or adds one, and every table is wrong until someone
      reports it. The only reliable test is on your own handset, with your own account, on the
      current app version. Test the full flow, not the login screen: sign in, check the balance,
      set up a payee you control, send a small payment, confirm the push notification arrives.
      If it fails, note three things before you conclude anything: whether sandboxed Play is
      installed in the same profile, whether the app is in the owner profile, and the exact
      message the app shows. That record tells you, and the community list, more than any table
      can, and it is the record a bank&rsquo;s support team will ask for.
    </Paragraph>

    <SectionHeading id="what-we-do-and-dont-do" index="06">What we will and will not do</SectionHeading>
    <Paragraph>
      We will not tell you a specific bank works, because we cannot promise it and we cannot test
      your account. We will not ask for your credentials, and we will not &ldquo;fix&rdquo; a
      banking app by disabling the security checks that protect it. What we do is prepare the
      phone properly, verify the installation, and point you at the official guidance and the
      community record so you can make an informed decision.
    </Paragraph>
    <Paragraph>
      Related reading: <ArticleLink to="/blog/whatsapp-on-grapheneos">WhatsApp on GrapheneOS</ArticleLink>{' '}
      for messaging, <ArticleLink to="/blog/google-maps-on-grapheneos">Google Maps</ArticleLink> for
      navigation, and <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      if this is making you think twice.
    </Paragraph>

    <BlogPostCTA primaryLabel="Check Your Must-Have Apps, Then Browse" secondaryLabel="Ask Us About Compatibility" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; PrivSec UK section retrieved and transcribed on the research date; GrapheneOS usage guidance quoted from grapheneos.org"
      versions="PrivSec community list (UK section), GrapheneOS usage page and Android Play Integrity documentation as published 15 December 2026. App versions vary; no apps were tested by us."
      sources={[
        { href: 'https://grapheneos.org/usage#banking-apps', label: 'GrapheneOS usage: banking apps' },
        { href: 'https://privsec.dev/posts/android/banking-applications-compatibility-with-grapheneos/', label: 'PrivSec international app reports (community-maintained)' },
        { href: 'https://developer.android.com/google/play/integrity/verdicts', label: 'Android Play Integrity verdicts' },
        { href: 'https://support.google.com/wallet/answer/12200245', label: 'Google Wallet troubleshooting' }
      ]}
    />
  </article>
);

export default GrapheneOSUkBankingAppsPost;
