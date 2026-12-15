import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 16 — GrapheneOS app permissions explained.
// Facts from grapheneos.org/features and /usage: Network and Sensors
// toggles are enabled by default for compatibility; when Network is denied
// GrapheneOS "pretends the network is down" so apps handle it gracefully;
// Contact Scopes defaults to an empty contacts list with per-contact grants;
// Storage Scopes as an alternative to broad storage permission. Android
// baseline permissions first, then what GrapheneOS adds.

const GrapheneOSAppPermissionsPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      GrapheneOS builds on Android&rsquo;s standard permissions with additional controls that can
      limit an app&rsquo;s access to networks, sensors and selected data. The rule throughout is
      the same: grant only the access a feature actually needs to function, and change a
      permission only when you understand what will stop working.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="android-baseline" index="01">What Android already does</SectionHeading>
    <Paragraph>
      Every Android app runs in a sandbox and cannot read another app&rsquo;s data
      (<SourceLink href="https://source.android.com/docs/security/app-sandbox">AOSP: application sandbox</SourceLink>).
      Dangerous permissions &mdash; location, camera, microphone, contacts, notifications, files
      &mdash; are requested at runtime and can be granted, denied, or granted only while the app
      is in use (<SourceLink href="https://support.google.com/android/answer/9431959?hl=en-GB">Android app permissions</SourceLink>).
      Location can be <em>precise</em> or <em>approximate</em>. All of this is present on
      GrapheneOS unchanged. What follows is what GrapheneOS adds on top.
    </Paragraph>

    <SectionHeading id="network-and-sensors" index="02">The Network and Sensors toggles</SectionHeading>
    <Paragraph>
      GrapheneOS adds two permissions Android does not have, both visible when you install an app
      and both on by default. The project is explicit about why: to avoid breaking compatibility,
      the added toggles are enabled by default, and the install screen shows them so you can turn
      them off before the app first runs (<SourceLink href="https://grapheneos.org/features#network-permission-toggle">features: Network permission toggle</SourceLink>).
    </Paragraph>
    <ComparisonTable
      caption="The two GrapheneOS permission toggles compared"
      columns={['Toggle', 'Controls', 'What happens when denied', 'A typical app that does not need it']}
      rows={[
        ['Network', 'All network access: Wi-Fi, mobile data, Bluetooth and other radios', 'GrapheneOS pretends the network is down. Apps see a connectivity problem rather than a revoked permission, and scheduled network jobs are not run, so they handle it gracefully instead of crashing', 'A calculator, an offline reader, a simple timer'],
        ['Sensors', 'All sensors not already covered by an Android permission (which covers camera, microphone, body sensors and activity)', 'Access to the remaining sensors is denied', 'Almost anything that is not a compass, a level or a fitness app']
      ]}
    />
    <Paragraph>
      The design choice matters. GrapheneOS did not make these toggles kill the app or throw
      errors; the usage guide describes it as &ldquo;friendly to apps and fully compatible rather
      than killing the application when it violates the rules&rdquo;
      (<SourceLink href="https://grapheneos.org/usage#network-and-sensors-toggle">usage: Network and Sensors toggles</SourceLink>).
      An app denied Network usually shows an offline state and carries on with what it can do
      locally. That makes it safe to try denying Network to any app and see whether you notice.
    </Paragraph>
    <Paragraph>
      Some apps do lose functionality when access is removed, and the briefest honest statement is:
      if an app stops working after you deny a toggle, you have learned what it needed the
      permission for. Decide whether you want that feature enough to grant it.
    </Paragraph>

    <SectionHeading id="storage-scopes" index="03">Storage Scopes</SectionHeading>
    <Paragraph>
      On Android, letting an app see your photos or files usually means letting it see all of
      them. Storage Scopes is an alternative: the app is treated as if it has no broad storage
      permission, and you grant it access to specific files or folders through the system picker.
      Your other files stay invisible to it. The usage guide notes one consequence to know
      about: with Storage Scopes, an app loses access to files it created if it is uninstalled
      and installed again, and you can re-grant them manually
      (<SourceLink href="https://grapheneos.org/usage#storage-scopes">usage: Storage Scopes</SourceLink>).
    </Paragraph>

    <SectionHeading id="contact-scopes" index="04">Contact Scopes</SectionHeading>
    <Paragraph>
      Contact access on Android is all-or-nothing: the Contacts permission grants read and write
      to every contact on the device, and many popular apps, messaging apps especially, refuse to
      work without it. Contact Scopes is the alternative. By default it acts as if your contacts
      list is empty, and you then grant access to specific contacts or groups
      (<SourceLink href="https://grapheneos.org/usage#contact-scopes">usage: Contact Scopes</SourceLink>).
      A messaging app with Contact Scopes sees only the people you have chosen to show it.
      Whether a particular app behaves well with that is something to test on its current
      version; the feature is designed to be compatible, but app behaviour varies.
    </Paragraph>
    <SubHeading id="scopes-or-profile">Scopes or a separate profile?</SubHeading>
    <Paragraph>
      Both limit what an app can see, and they suit different situations. Scopes are the lighter
      tool: the app stays in your main profile, keeps working alongside your other apps, and
      simply sees a curated subset of your files or contacts. That is right for a messaging app
      you use daily, where you want it to find the handful of people you actually message. A
      separate <ArticleLink to="/blog/grapheneos-user-profiles">user profile</ArticleLink> is the
      heavier tool: the app gets its own space, its own data and its own encryption keys, and
      cannot see anything in your main profile at all. That is right for an app you do not
      trust, or for a set of Google-dependent apps you want kept away from the rest of your
      life. If you find yourself denying an app most of what it asks for, the profile is usually
      the better answer; if you are denying one thing, the scope is.
    </Paragraph>

    <SectionHeading id="practical-table" index="05">What to grant, app by app</SectionHeading>
    <ComparisonTable
      caption="Typical permissions for common app types; individual apps vary, so check what each one asks for"
      columns={['App type', 'Needs', 'Does not need', 'Try denying']}
      rows={[
        ['Calculator, offline reader, timer', 'Nothing sensitive', 'Network, location, contacts, sensors', 'Network'],
        ['Navigation', 'Precise location while using', 'Contacts, microphone', 'Location all the time (unless you use live sharing)'],
        ['Messaging', 'Microphone for calls; notifications; contacts if you want name matching &mdash; or Contact Scopes for a subset', 'Location all the time; camera unless you send video', 'Contacts, then grant to specific people'],
        ['Camera', 'Camera; microphone for video; files for saving', 'Location unless you geotag', 'Location'],
        ['Social or news app', 'Depends on features you use', 'Often contacts, precise location, sensors', 'Network first to see what it does offline'],
        ['Banking app', 'Camera for cheque or document capture if you use it; notifications', 'Location; contacts; sensors', 'Each one separately; banking apps can be sensitive about profile and Play Services, so test before relying on it']
      ]}
    />
    <Paragraph>
      No two apps ask for exactly the same things, so treat the table as a starting point and
      read what each app actually requests. The point is not a universal list but the habit:
      when an app asks for something, ask what feature needs it.
    </Paragraph>

    <SectionHeading id="reviewing" index="06">Reviewing permissions over time</SectionHeading>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1">Review permissions after every app update. Updates can add features that ask for new access.</li>
      <li className="pl-1">Review whenever an app introduces a feature you did not ask for.</li>
      <li className="pl-1">Settings &gt; Apps &gt; [app] &gt; Permissions shows the current state and lets you change it.</li>
      <li className="pl-1">Change one permission at a time and use the app, so you know what any change did.</li>
      <li className="pl-1">If an app misbehaves after a permission change, revert that change first before looking for other causes.</li>
    </ol>
    <WarningCallout title="What not to do">
      <li>Do not disable system-level protections just to force an app to run. The exploit-protection compatibility mode exists for app crashes, not for convenience.</li>
      <li>Do not grant a permission because an app nags. Decide based on what the app is for.</li>
      <li>Do not assume a permission you granted once is still needed.</li>
    </WarningCallout>
    <SubHeading id="network-as-firewall">The Network toggle as a firewall</SubHeading>
    <Paragraph>
      Denying Network is the most consequential change you can make to an app, and the safest to
      try. GrapheneOS does not kill the app or throw errors; it pretends the network is down, so
      a well-written app shows an offline state and carries on with what it can do locally, and
      scheduled network jobs simply do not run. The FAQ notes a side benefit: an app that cannot
      reach the internet stops &ldquo;trying to access the internet and draining battery&rdquo;
      (<SourceLink href="https://grapheneos.org/faq">GrapheneOS FAQ</SourceLink>). The usage
      guide&rsquo;s approach is to deny it on the install screen, before the app first runs, and see
      what you miss. Most offline-first apps miss nothing; most social and shopping apps miss
      everything, which is the point.
    </Paragraph>

    <SectionHeading id="what-permissions-dont-cover" index="07">What permissions do not cover</SectionHeading>
    <Paragraph>
      Two things are easy to overestimate. First, an app can still collect anything you type
      into it. Granting or denying Network says nothing about what the app does with information
      you enter; if you sign in, it knows who you are regardless of toggles. Second, Network
      access alone does not determine an app&rsquo;s privacy behaviour. An app with Network allowed
      may collect very little; an app with Network denied may still read everything you give it
      locally and wait. Permissions reduce what an app can take by itself; they are not a
      judgement on the app&rsquo;s intentions.
    </Paragraph>
    <Paragraph>
      Permissions work within a profile; <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink>{' '}
      let you keep whole apps separate as well. For the everyday-app view of all this,{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      has the checklist, and <ArticleLink to="/blog/whatsapp-on-grapheneos">the WhatsApp guide</ArticleLink>{' '}
      and <ArticleLink to="/blog/google-maps-on-grapheneos">the Google Maps guide</ArticleLink>{' '}
      apply these controls to two specific apps. For organisations,{' '}
      <ArticleLink to="/blog/mobile-privacy-for-business-professionals">the business-professional guide</ArticleLink>{' '}
      puts permissions in a wider context.
    </Paragraph>

    <BlogPostCTA primaryLabel="Explore Phones with Flexible Privacy Controls" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; permission facts quoted from grapheneos.org/features and /usage; Android baseline from Google and AOSP documentation"
      versions="GrapheneOS features (Network permission toggle, Sensors permission toggle, Storage Scopes, Contact Scopes) and usage guide, Android permissions help, AOSP app-sandbox documentation; as published 15 December 2026. No apps were tested by us."
      sources={[
        { href: 'https://support.google.com/android/answer/9431959?hl=en-GB', label: 'Android permission management' },
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features and added permissions' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage: Storage and Contact Scopes' }
      ]}
    />
  </article>
);

export default GrapheneOSAppPermissionsPost;
