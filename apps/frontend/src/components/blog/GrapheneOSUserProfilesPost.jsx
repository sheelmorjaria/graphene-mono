import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 15 — GrapheneOS user profiles explained.
// Facts from grapheneos.org/features: profiles are isolated workspaces with
// their own apps, app data and profile data; apps can't see other profiles;
// each profile has its own encryption keys; GrapheneOS raises the limit to
// 32 secondary profiles (31 + guest); End session logs out and purges disk
// encryption keys from memory. Owner/secondary/guest vs sandbox vs work
// profile vs Private Space are different tools.


const GrapheneOSUserProfilesPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Android user profiles provide separate spaces for apps and their data, and GrapheneOS
      enhances the way you can manage those spaces. Profiles can keep different activities apart
      without requiring multiple physical phones: work apps in one, personal apps in another,
      with each unable to read the other&rsquo;s data.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="not-the-same-thing" index="01">Profiles are not the same as the sandbox, a work profile or Private Space</SectionHeading>
    <Paragraph>
      Several Android features get called &ldquo;separate&rdquo; and are easily confused. They are
      different tools with different purposes:
    </Paragraph>
    <ComparisonTable
      caption="Android and GrapheneOS separation features compared"
      columns={['Feature', 'What it separates', 'Where it comes from', 'Use it for']}
      rows={[
        ['App sandbox', 'Every app from every other app, always', 'Android baseline', 'Nothing to decide; it is how Android works'],
        ['User profile', 'Whole sets of apps and their data, with separate lock and encryption keys', 'Android, improved by GrapheneOS', 'Work versus personal; testing an app; guest use'],
        ['Work profile', 'Managed apps inside a profile, controlled by an organisation&rsquo;s device manager', 'Android Enterprise / an MDM', 'Company-managed devices, where the employer controls the work side'],
        ['Private Space', 'A hidden area for apps inside your main profile', 'Recent stock Android', 'Hiding a few apps from a borrowed phone'],
        ['Contact Scopes / Storage Scopes', 'Which contacts or files one app can see', 'GrapheneOS', 'Limiting a single app without a separate profile']
      ]}
    />
    <Paragraph>
      The key difference between a user profile and the others is isolation with its own keys.
      On GrapheneOS, a user profile is &ldquo;an isolated workspace with its own instances of apps,
      app data and profile data (contacts, media store, home directory, etc.)&rdquo;; apps cannot see
      the apps in other profiles, and each profile has its own encryption keys based on its lock
      method (<SourceLink href="https://grapheneos.org/features#improved-user-profiles">GrapheneOS features: user profiles</SourceLink>).
      A work profile and Private Space live <em>inside</em> your main profile and share its
      encryption; a second user profile does not.
    </Paragraph>

    <SectionHeading id="the-three-kinds" index="02">Owner, secondary and guest</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">The owner profile</strong>{' '}
        is the first one set up and the one with administrative powers: installing apps into other
        profiles, adding and removing profiles, changing settings. Some apps, several UK banking
        apps among them, will only run here. Treat it as your main profile.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Secondary user profiles</strong>{' '}
        are full additional spaces with their own apps, data, lock and encryption keys. GrapheneOS
        raises Android&rsquo;s limit of four secondary profiles to{' '}
        <strong className="text-text-primary">32 (31 plus guest)</strong> so the feature can be used
        freely. A second profile is where you put the apps you want kept apart.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">The guest profile</strong>{' '}
        is a throwaway space for handing the phone to someone. Nothing persists after the session
        ends.
      </Bullet>
    </ul>

    <SectionHeading id="how-it-looks" index="03">A typical arrangement, in words</SectionHeading>
    <Paragraph>
      Since a picture is worth a thousand words, here is the layout most people want, described
      so you can picture it:
    </Paragraph>
    <ComparisonTable
      caption="A typical two-profile arrangement for work and personal use"
      columns={['Profile', 'Apps in it', 'Google Play?', 'Lock', 'What it is for']}
      rows={[
        ['Owner', 'Messaging, camera, banking, authenticator, personal apps', 'Optional; sandboxed only if a personal app needs it', 'Your normal unlock', 'Everyday life'],
        ['Secondary', 'Work apps: email, Teams or Slack, work browser', 'Sandboxed Play in this profile only, if work apps need it', 'A separate credential', 'Keeps work data and work apps out of your personal space'],
        ['Guest', 'Nothing saved', 'No', 'None', 'Letting someone check something on your phone']
      ]}
    />
    <Paragraph>
      An app in the secondary profile has its own copy of its data and cannot read the contacts,
      messages or files in the owner profile. Signing in to the same service in both profiles
      gives two separate app installs with two separate data stores, not one shared one.
    </Paragraph>

    <SectionHeading id="sessions-and-notifications" index="04">Sessions, end session and notifications</SectionHeading>
    <Paragraph>
      Profiles can be running or at rest. When you switch to a secondary profile it starts; when
      you switch away it may keep running in the background so its apps can receive notifications.
      GrapheneOS adds an <strong className="text-text-primary">End session</strong> action that
      logs out of a profile: none of its apps can run, and the disk encryption keys are purged from
      memory and hardware registers, putting the profile back at rest
      (<SourceLink href="https://grapheneos.org/features#end-session">features: End session</SourceLink>).
      It is the closest thing to switching a work phone off without switching your phone off.
    </Paragraph>
    <Paragraph>
      Notifications from a background profile depend on the{' '}
      <strong className="text-text-primary">notification forwarding</strong> setting, and on the
      profile being awake. Forwarding is a setting, not a guarantee in every state: a logged-out
      profile forwards nothing. If you rely on work alerts arriving instantly, test what happens
      when you have ended the session. Apps with their own push mechanism may behave differently
      from apps using Google&rsquo;s.
    </Paragraph>

    <SectionHeading id="creating-and-deleting" index="05">Creating, switching and removing profiles</SectionHeading>
    <Paragraph>
      Profiles are managed in Settings &gt; System &gt; Multiple users (the exact path can move
      between releases). Creating one is quick; you choose a name and a lock. Switching is from
      the user icon in the quick settings shade or the lock screen. GrapheneOS adds a toggle in
      the user management settings to <strong className="text-text-primary">disable app
      installation</strong> in secondary profiles, so you can set a profile up and then stop
      further apps being added to it.
    </Paragraph>
    <WarningCallout title="Deleting a profile erases its data">
      <li>Removing a profile deletes every app and every file in it. There is no undo.</li>
      <li>Back up anything in that profile you need before you remove it.</li>
      <li>Export from each app; a profile does not &ldquo;merge back&rdquo; into the owner profile.</li>
    </WarningCallout>

    <SectionHeading id="practical-examples" index="06">What people actually use them for</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Work and personal on one phone.</strong> The classic case. Work apps never see personal data and vice versa.</Bullet>
      <Bullet><strong className="text-text-primary">A quarantine profile for one app.</strong> Put the app that insists on too many permissions in its own profile with nothing else in it, and see what it does.</Bullet>
      <Bullet><strong className="text-text-primary">A Google profile.</strong> Keep the owner profile Google-free and install sandboxed Play only in a secondary profile with the few apps that need it.</Bullet>
      <Bullet><strong className="text-text-primary">Guest use.</strong> Hand the phone to someone to look something up or take a photo without exposing anything.</Bullet>
      <Bullet><strong className="text-text-primary">Testing.</strong> Trying a new app without letting it near your real accounts.</Bullet>
    </ul>

    <SectionHeading id="limitations" index="07">Limitations worth knowing</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Same phone underneath.</strong> One device, one carrier, one IMEI, one IP address. Profiles do not make you a different person to your network.</Bullet>
      <Bullet><strong className="text-text-primary">Not anonymity online.</strong> Signing in to a service in two profiles is still signing in to that service twice. Profiles separate data on the phone; they do not create separate identities across online services.</Bullet>
      <Bullet><strong className="text-text-primary">Storage and updates are per profile.</strong> An app installed in two profiles exists twice and updates twice.</Bullet>
      <Bullet><strong className="text-text-primary">App restrictions.</strong> Some apps refuse to run outside the owner profile; the banking-app guide covers this.</Bullet>
      <Bullet><strong className="text-text-primary">Not a managed work profile.</strong> An organisation that requires MDM-controlled work profiles or device management has different requirements. GrapheneOS profiles are a user feature, not an enterprise one.</Bullet>
    </ul>
    <Paragraph>
      Permissions work per profile, so <ArticleLink to="/blog/grapheneos-app-permissions">the permissions
      guide</ArticleLink> is the companion to this one. For where profiles fit in the banking-app
      picture, <ArticleLink to="/blog/grapheneos-uk-banking-apps">the banking guide</ArticleLink> names the
      apps that are owner-profile only, and{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      shows the three-profile arrangement in context. For organisations,{' '}
      <ArticleLink to="/blog/secure-smartphones-small-business-uk">the small-business guide</ArticleLink>{' '}
      explains why profiles are not a substitute for managed devices.
    </Paragraph>

    <BlogPostCTA primaryLabel="Learn Which GrapheneOS Set-up Fits Your Day" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; profile facts quoted from grapheneos.org/features"
      versions="GrapheneOS features page (Improved user profiles, More user profiles, End session, Disabling app installation) and usage guide, as published 15 December 2026. No screenshots were captured."
      sources={[
        { href: 'https://grapheneos.org/features', label: 'GrapheneOS features: improved user profiles' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage and sandboxed Play' },
        { href: 'https://source.android.com/docs/security/app-sandbox', label: 'Android application sandbox' }
      ]}
    />
  </article>
);

export default GrapheneOSUserProfilesPost;
