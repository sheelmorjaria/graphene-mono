import { SectionHeading, SubHeading, Paragraph, Bullet, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 06 — Does WhatsApp work on GrapheneOS?
// WhatsApp provides an official Android app. The honest framing: it can
// generally be used; notifications, backups and migration depend on version
// and configuration; test the features you need. We have not run the app and
// say so.

const WhatsappOnGrapheneOSPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      WhatsApp provides an official Android app and can generally be used on compatible
      GrapheneOS devices. How notifications, backups and chat migration behave depends on the app
      version and how the phone is set up. We have not run WhatsApp on GrapheneOS ourselves, so
      we will not tell you it &ldquo;works&rdquo; &mdash; we will tell you what the official sources say,
      what the dependencies are, and exactly what to test before you rely on it.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="installing" index="01">Install it from an official source</SectionHeading>
    <Paragraph>
      WhatsApp publishes an Android app through two official routes: its own download page
      (<SourceLink href="https://www.whatsapp.com/download/android">whatsapp.com/download/android</SourceLink>)
      and the Google Play listing. On a GrapheneOS phone you have the same two options as for
      any Play-dependent app: install from the Play Store once{' '}
      <SourceLink href="https://grapheneos.org/usage#sandboxed-google-play-installation">sandboxed Google Play</SourceLink>{' '}
      is set up in that profile, or obtain the app from WhatsApp&rsquo;s site directly. Do not
      install a WhatsApp APK from a third-party app store, a forum link or a file-sharing site.
      Modified builds of popular messaging apps are a known way to lose your messages and your
      contacts&rsquo; privacy along with them, and there is no reason to take that risk when the
      official app is available.
    </Paragraph>

    <SectionHeading id="everyday-use" index="02">Registration, messages and calls</SectionHeading>
    <Paragraph>
      Registering WhatsApp ties the account to your phone number; that is how the service
      identifies you, on any operating system. Once registered, text messages, voice notes,
      images and voice and video calls are the app doing what it normally does. The parts that
      depend on something else are:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet>
        <strong className="text-text-primary">Notifications.</strong>{' '}
        WhatsApp on Android routes push notifications through Google&rsquo;s messaging service. With
        sandboxed Play installed in the same profile, notifications are delivered the normal way.
        Without it, the app has to maintain its own connection and messages may arrive late, or
        not at all, when the phone has been idle. If reliable notifications matter to you, this is
        the single biggest reason to install sandboxed Play.
      </Bullet>
      <Bullet>
        <strong className="text-text-primary">Backups.</strong>{' '}
        Google Drive backup depends on Google services. Test backup and restore on your
        configuration before you trust it with your history; see the privacy section below for
        what a backup contains.
      </Bullet>
    </ul>
    <Paragraph>
      Test both configurations, with and without sandboxed Play, before you decide. Leave the
      phone idle for a few hours and see whether messages arrive promptly. That is a more
      reliable answer than anything a guide can give you.
    </Paragraph>

    <SectionHeading id="permissions" index="03">Grant only what each feature needs</SectionHeading>
    <ComparisonTable
      caption="WhatsApp permissions by function, and whether to grant them"
      columns={['Permission', 'What it enables', 'Grant if']}
      rows={[
        ['Contacts', 'Shows which of your contacts use WhatsApp; names in group chats', 'You want that convenience. Contact Scopes can show a chosen subset instead'],
        ['Microphone', 'Voice notes and calls', 'Yes'],
        ['Camera', 'Photos, video, video calls', 'Yes'],
        ['Notifications', 'Alerts for new messages', 'Yes — and test that they actually arrive'],
        ['Photos and videos / files', 'Sending and saving media', 'Yes; Storage Scopes can limit it to selected items'],
        ['Location', 'Sharing your location in a chat', 'Only if you use it'],
        ['Nearby devices', 'Pairing with some accessories', 'Only if you use it']
      ]}
    />
    <Paragraph>
      GrapheneOS&rsquo;s <ArticleLink to="/blog/grapheneos-app-permissions">Storage Scopes and Contact Scopes</ArticleLink>{' '}
      let you give WhatsApp a subset of your contacts or photos rather than the whole library.
      Whether WhatsApp behaves well with that is something to test on the current app version;
      we would not promise either way.
    </Paragraph>

    <SectionHeading id="privacy" index="04">What is encrypted, and what is not</SectionHeading>
    <Paragraph>
      WhatsApp describes personal messages and calls as end-to-end encrypted
      (<SourceLink href="https://www.whatsapp.com/download/mobile">whatsapp.com/download</SourceLink>).
      That protection is real and applies on GrapheneOS exactly as on any other phone, because it
      is implemented inside the app. It is also narrower than &ldquo;private&rdquo;. End-to-end
      encryption covers the content of your messages and calls. It does not cover your account
      information, who you talk to and when (the service metadata), your interactions with
      businesses on the platform, or anything you choose to back up to cloud storage unless you
      have turned on encrypted backups. The details are in the{' '}
      <SourceLink href="https://www.whatsapp.com/legal/privacy-policy-uk">WhatsApp UK privacy policy</SourceLink>,
      and they apply regardless of which operating system the app runs on.
    </Paragraph>
    <Paragraph>
      On backups specifically: WhatsApp offers an encrypted backup option. If you enable it, you
      set a password or a recovery key, and <strong className="text-text-primary">if you lose both
      you lose the backup</strong> &mdash; WhatsApp cannot decrypt it for you. Decide whether you
      want that before you enable it, and keep the recovery key somewhere that is not the phone.
      Running GrapheneOS does not change any of this; it is a property of the app.
    </Paragraph>

    <SectionHeading id="switching" index="05">Switching your chats over</SectionHeading>
    <Paragraph>
      Do not assume that moving your WhatsApp history to a GrapheneOS phone works exactly as it
      does between two stock Android phones or from an iPhone. WhatsApp provides chat transfer
      features and Google publishes a{' '}
      <SourceLink href="https://support.google.com/android/answer/14669513">guide to copying apps and data when switching to Android</SourceLink>,
      but those flows assume Google services on both ends. On a GrapheneOS phone the
      Google-service-dependent path may not be available, and the local QR-code transfer between
      two phones may be the practical route. Test the method you intend to use, with the old
      phone in hand, before you wipe or sell anything.
    </Paragraph>
    <WarningCallout title="Keep your old phone until you are sure">
      <li>Confirm your history has arrived on the new phone before you reset the old one.</li>
      <li>Confirm you can still receive the SMS or call verification if registration asks again.</li>
      <li>If you rely on WhatsApp for two-factor codes from other services, check those too.</li>
    </WarningCallout>
    <Paragraph>
      Our guide to <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">switching from iPhone</ArticleLink>{' '}
      and <ArticleLink to="/blog/switching-from-samsung-to-grapheneos">from Samsung</ArticleLink> cover
      the wider migration; this article is only about WhatsApp.
    </Paragraph>

    <SectionHeading id="faq" index="06">Questions people ask</SectionHeading>
    <SubHeading id="faq-groups">Group chats?</SubHeading>
    <Paragraph>The app supports them; nothing about GrapheneOS changes that. Notifications in busy groups are the thing to test, for the push-notification reason above.</Paragraph>
    <SubHeading id="faq-calls">Voice and video calls?</SubHeading>
    <Paragraph>These use the microphone and camera permissions and the app&rsquo;s own end-to-end encryption. Grant both permissions and test a call.</Paragraph>
    <SubHeading id="faq-idle">Notifications while the phone has been idle?</SubHeading>
    <Paragraph>The honest answer is: test it, with and without sandboxed Play, over several hours of idle time. This is the behaviour most likely to differ from a stock phone.</Paragraph>
    <SubHeading id="faq-without-play">Can I use it without Google Play entirely?</SubHeading>
    <Paragraph>You can install it from WhatsApp&rsquo;s own site and it will register and send messages. Whether notifications arrive reliably without Play is the thing to verify for yourself.</Paragraph>
    <SubHeading id="faq-alternatives">Is there a messaging app that does not depend on Google at all?</SubHeading>
    <Paragraph>Signal does not need Google Play Services and is end-to-end encrypted by default, including with no cloud backup to think about. If messaging is your main use for the phone, it is worth considering alongside or instead of WhatsApp.</Paragraph>

    <BlogPostCTA primaryLabel="Explore Phones for Everyday Communication" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; claims taken from WhatsApp's own download and privacy pages and GrapheneOS documentation. No hands-on testing performed."
      versions="WhatsApp download and UK privacy policy pages, GrapheneOS usage guide, as published 15 December 2026. App version varies."
      sources={[
        { href: 'https://www.whatsapp.com/download/android', label: 'Official WhatsApp Android app' },
        { href: 'https://www.whatsapp.com/legal/privacy-policy-uk', label: 'WhatsApp UK privacy policy' },
        { href: 'https://www.whatsapp.com/download/mobile', label: 'WhatsApp download and encryption description' },
        { href: 'https://support.google.com/android/answer/14669513', label: 'Google: copy apps and data when switching to Android' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }
      ]}
    />
  </article>
);

export default WhatsappOnGrapheneOSPost;
