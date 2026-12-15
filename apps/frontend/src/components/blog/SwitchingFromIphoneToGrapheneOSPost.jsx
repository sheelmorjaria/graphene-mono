import { SectionHeading, SubHeading, Paragraph, Bullet, NumberedSteps, NumberedStep, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 13 — Switching from iPhone to GrapheneOS: UK migration checklist.
// Do not erase/sell the iPhone until essentials have moved. Apple tools for
// Apple data; Google's stock-Android transfer flows are NOT assumed to apply
// to GrapheneOS; iMessage deregistration per Apple's own page; Apple
// Watch/Wallet/AirTags have no Android equivalent.

const SwitchingFromIphoneToGrapheneOSPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Moving from an iPhone to GrapheneOS is practical for many people, but do not erase or sell
      your iPhone until you have successfully moved your essential data, account access and
      services. The order of the steps below matters more than the steps themselves: the phone
      you are leaving is the key to most of the things you need to recover, and it is far easier
      to do this with it still in your hand.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="before-you-buy" index="01">Before you buy anything: take inventory</SectionHeading>
    <Paragraph>
      The point of this step is to find the one thing that would make the switch a mistake
      before you have spent money. Go through the list and write down the answer for each.
    </Paragraph>
    <ComparisonTable
      caption="Inventory of iPhone-dependent apps, accounts and services before switching to GrapheneOS"
      columns={['Item', 'Ask yourself', 'Where it ends up on GrapheneOS']}
      rows={[
        ['Must-have apps', 'Does each one run without Google services, or with sandboxed Play? Check, do not assume', 'App Store alternatives, Aurora Store, or sandboxed Play'],
        ['Banking apps', 'Tested on GrapheneOS? Which functions?', 'See the banking guide; some refuse to run'],
        ['Subscriptions', 'Which are billed through Apple and need moving to web billing?', 'Re-subscribe on the web where the service allows'],
        ['Password manager', 'Can you export your vault, and open it on the new phone?', 'Install from F-Droid or Aurora; import the export'],
        ['Two-factor authenticator', 'Are your tokens transferable, or tied to this iPhone?', 'Transfer before wiping; not every authenticator moves tokens'],
        ['Passkeys', 'Which services use them, and can each be moved or re-enrolled?', 'Re-enrol on the new phone per service; keep a fallback sign-in'],
        ['iMessage and FaceTime', 'Who reaches you only on iMessage?', 'They will need your number or another app'],
        ['Apple Pay', 'Do you rely on tap-to-pay?', 'Not available on GrapheneOS; carry a card'],
        ['Apple Watch, AirTags', 'In use?', 'No Android equivalent; sell or repurpose'],
        ['Photos and videos', 'How many, and where are they stored?', 'Export via Apple&rsquo;s tools; verify the export'],
        ['WhatsApp and other messengers', 'How will chat history move?', 'Test the official transfer route before wiping']
      ]}
    />

    <SectionHeading id="back-up-and-export" index="02">Back up and export your data with Apple&rsquo;s tools</SectionHeading>
    <Paragraph>
      For the data Apple holds, use Apple&rsquo;s own export routes rather than a third-party tool.
      Apple&rsquo;s <SourceLink href="https://support.apple.com/en-gb/118257">guide to transferring a
      copy of your iCloud Photos</SourceLink> covers photos and video; contacts and calendars can
      be exported as vCard and iCal files or synced through a service you choose; documents can
      be saved from the Files app. Choose a secure local export if you can, or a cloud
      destination you trust. Then <strong className="text-text-primary">open the exported files and
      check they are complete</strong> before going further. An export you have not verified is a
      hope, not a backup.
    </Paragraph>
    <Paragraph>
      One thing we will not promise: that all iCloud content can be imported into Android. Some
      of it can be moved; some of it is Apple-only. Accept that before you start rather than
      discovering it afterwards.
    </Paragraph>

    <SectionHeading id="passwords-and-passkeys" index="03">Passwords and passkeys: plan recovery first</SectionHeading>
    <Paragraph>
      This is the step people skip and then regret. Before you touch the new phone:
    </Paragraph>
    <NumberedSteps>
      <NumberedStep lead="Export your password vault">using your password manager&rsquo;s own export function, and keep the export file somewhere encrypted and temporary.</NumberedStep>
      <NumberedStep lead="Confirm you can install the same password manager">on the new phone and import that file. Do this before you wipe the old one.</NumberedStep>
      <NumberedStep lead="Move your two-factor tokens">using your authenticator app&rsquo;s approved transfer or export. Not every authenticator supports this; if yours does not, move each account individually by re-enrolling it on the new phone while you still have the old one to log in with.</NumberedStep>
      <NumberedStep lead="List every service where you use passkeys">and for each, either use the service&rsquo;s own passkey-transfer feature or sign in another way and create a new passkey on the new phone.</NumberedStep>
      <NumberedStep lead="Delete the credential export files">once everything is confirmed working on the new phone. A passwords file left on a laptop is a liability.</NumberedStep>
    </NumberedSteps>

    <SectionHeading id="imessage" index="04">Deregister iMessage so people can still text you</SectionHeading>
    <Paragraph>
      If you switched to a non-Apple phone and are not getting messages, Apple says you may need
      to deregister iMessage (<SourceLink href="https://support.apple.com/en-gb/102455">Apple: deregister iMessage</SourceLink>).
      With your iPhone still in hand, turn iMessage off in Settings before you move the SIM. If
      you no longer have the iPhone, Apple provides an online self-service tool on the same page
      to deregister your number. Follow Apple&rsquo;s instructions; this is not something to
      improvise, and getting it wrong means contacts who previously messaged you on iMessage see
      their messages go nowhere.
    </Paragraph>

    <SectionHeading id="whatsapp" index="05">WhatsApp, specifically</SectionHeading>
    <Paragraph>
      Google documents an Android transfer route for WhatsApp chats when switching from an
      iPhone (<SourceLink href="https://support.google.com/android/answer/14669513">Google: transfer
      WhatsApp data to a new Android</SourceLink>). That flow is written for stock Android phones
      with Google services and the Switch to Android app; we cannot tell you it will behave
      identically on GrapheneOS. Treat it as something to test with your chat history intact,
      with the old iPhone available, and fall back to WhatsApp&rsquo;s own QR-code transfer between
      the two phones if it does not. Our <ArticleLink to="/blog/whatsapp-on-grapheneos">WhatsApp
      guide</ArticleLink> goes into this in more detail.
    </Paragraph>

    <SectionHeading id="subscriptions-and-purchases" index="06">Subscriptions, purchases and things billed through Apple</SectionHeading>
    <Paragraph>
      Anything you pay for through Apple &mdash; iCloud storage, Apple Music, Apple TV, apps
      bought on the App Store, in-app subscriptions &mdash; is tied to your Apple account, not to
      the phone. Moving to a Pixel does not cancel any of it, and the App Store apps will not
      come with you. Go through your subscriptions list before you switch and decide, for each
      one, whether to:
    </Paragraph>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Keep it and use it on the web or on the Pixel.</strong> Many streaming and storage services have Android apps or websites that work on GrapheneOS; check each one, and where an app needs Google Play, whether sandboxed Play in its profile is acceptable to you.</Bullet>
      <Bullet><strong className="text-text-primary">Move billing away from Apple.</strong> Re-subscribe directly with the service so you are not paying Apple for something you now use elsewhere.</Bullet>
      <Bullet><strong className="text-text-primary">Cancel it.</strong> If it is an Apple-only service, it goes no further than the iPhone.</Bullet>
    </ul>
    <Paragraph>
      iCloud storage is the one to handle carefully. If your iPhone backup lives in iCloud, and
      you intend to erase the iPhone, make sure anything in that backup you still want has been
      exported and verified first. The backup is not a substitute for the data being somewhere
      you can open it.
    </Paragraph>

    <SectionHeading id="photos-in-practice" index="07">Photos in practice</SectionHeading>
    <Paragraph>
      Photos are usually the largest and most emotionally important thing to move, and the one
      where a half-finished job is noticed years later. Three routes, in order of how much we
      would trust them:
    </Paragraph>
    <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400 text-text-secondary">
      <li className="pl-1"><strong className="text-text-primary">Direct to a computer.</strong> Connect the iPhone by USB, import the photos to the computer as plain files, check the count against what the iPhone says it holds, then copy them to the Pixel. Originals, no recompression, verifiable at each step.</li>
      <li className="pl-1"><strong className="text-text-primary">Apple&rsquo;s iCloud Photos transfer.</strong> Apple can send a copy of your iCloud Photos to another service (<SourceLink href="https://support.apple.com/en-gb/118257">Apple: transfer a copy of your iCloud Photos</SourceLink>). Useful if your library is large and mostly in the cloud; choose a destination you are comfortable with, and verify the copy.</li>
      <li className="pl-1"><strong className="text-text-primary">A storage app on both phones.</strong> Workable, but you are trusting a third party with the entire library and often accepting recompression. Least preferred.</li>
    </ol>
    <Paragraph>
      Whichever you choose, check the result on the Pixel before erasing anything: open a
      sample of photos from different years, check videos play, and confirm the oldest ones
      arrived &mdash; they are the ones that tend to be missed.
    </Paragraph>

    <SectionHeading id="the-switch-itself" index="08">The switch itself, in order</SectionHeading>
    <NumberedSteps>
      <NumberedStep lead="Prepare the Pixel">with GrapheneOS, following the <SourceLink href="https://grapheneos.org/install/web">official installer</SourceLink> or buying it prepared.</NumberedStep>
      <NumberedStep lead="Verify the installation">before you add any data (<ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">how to verify</ArticleLink>).</NumberedStep>
      <NumberedStep lead="Move the SIM, or set up an eSIM">following your carrier&rsquo;s guidance; carriers handle eSIM transfer differently, so check with yours before you start.</NumberedStep>
      <NumberedStep lead="Set up the phone">without a Google account, then install sandboxed Play only in the profile and for the apps that need it.</NumberedStep>
      <NumberedStep lead="Restore your password manager and authenticator first, then everything else">in the order from the previous section.</NumberedStep>
      <NumberedStep lead="Test calls, messages, mobile data, every banking app and account recovery">on the new phone while the iPhone is still active.</NumberedStep>
      <NumberedStep lead="Only then erase the iPhone">using Apple&rsquo;s instructions for a secure reset, and deregister it from your Apple account if you are selling it.</NumberedStep>
    </NumberedSteps>

    <WarningCallout title="What does not transfer">
      <li>Apple Watch, AirTags and HomePod have no Android equivalent and will not pair with the Pixel.</li>
      <li>Apple Pay does not exist on Android, and Google Wallet tap-to-pay is not available on GrapheneOS. You will use a physical card.</li>
      <li>iMessage and FaceTime are Apple-only; your contacts on those services need another route to you.</li>
      <li>iCloud-only data and Apple-only app purchases stay with Apple.</li>
    </WarningCallout>
    <Paragraph>
      If you have not yet decided whether GrapheneOS is right for you,{' '}
      <ArticleLink to="/blog/grapheneos-vs-iphone-privacy">GrapheneOS vs iPhone privacy</ArticleLink>{' '}
      is written for that question, and{' '}
      <ArticleLink to="/blog/is-a-degoogled-phone-right-for-you">is a de-Googled phone right for you</ArticleLink>{' '}
      has the two-week trial checklist. Coming from a Samsung instead?{' '}
      <ArticleLink to="/blog/switching-from-samsung-to-grapheneos">That checklist</ArticleLink> is separate.
    </Paragraph>

    <BlogPostCTA primaryLabel="Choose a Supported Phone After Checking Your Essentials" />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; Apple and Google procedures quoted from their support pages; GrapheneOS steps from the official installer documentation"
      versions="Apple Support (iMessage deregistration, iCloud Photos transfer), Android Help (iPhone-to-Android transfer, WhatsApp transfer), grapheneos.org/install/web; as published 15 December 2026. No migration was performed by us."
      sources={[
        { href: 'https://support.apple.com/en-gb/102455', label: 'Apple: deregister iMessage' },
        { href: 'https://support.apple.com/en-gb/118257', label: 'Apple: transfer a copy of your iCloud Photos' },
        { href: 'https://support.google.com/android/answer/13626960', label: 'Google: copy apps and data from an iPhone' },
        { href: 'https://support.google.com/android/answer/14669513', label: 'Google: transfer WhatsApp data to a new Android' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage guide' }
      ]}
    />
  </article>
);

export default SwitchingFromIphoneToGrapheneOSPost;
