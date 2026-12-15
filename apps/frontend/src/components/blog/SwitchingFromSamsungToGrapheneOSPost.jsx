import { SectionHeading, SubHeading, Paragraph, Bullet, NumberedSteps, NumberedStep, ComparisonTable, WarningCallout, BlogPostCTA, SourceLink, ArticleLink, RetailerDisclosure, FactFile } from './postTypography';

// Article 14 — Switching from Samsung to GrapheneOS: a step-by-step checklist.
// GrapheneOS cannot be installed on a Samsung. Samsung-specific services are
// each their own product; Smart Switch targets Samsung's own phones and is not
// a universal transfer to GrapheneOS. Safe export formats; keep the Galaxy
// until the acceptance checklist passes.

const SwitchingFromSamsungToGrapheneOSPost = () => (
  <article data-testid="blog-post-content">
    <Paragraph>
      Moving from a Galaxy phone to a supported Pixel running GrapheneOS is a move between
      Android-based systems, so more transfers than from an iPhone &mdash; but Samsung&rsquo;s
      proprietary software and backup tools may not carry everything across. The approach that
      works is to export data in open formats you can verify, rather than rely on any single
      transfer tool.
    </Paragraph>

    <RetailerDisclosure />

    <SectionHeading id="you-need-a-pixel" index="01">GrapheneOS cannot go on a Samsung</SectionHeading>
    <Paragraph>
      This is the first thing to be clear about. GrapheneOS runs only on the devices it
      officially supports, which are Pixels
      (<SourceLink href="https://grapheneos.org/faq#supported-devices">FAQ: supported devices</SourceLink>).
      There is no way to install it on a Galaxy, a Nothing phone or any other manufacturer&rsquo;s
      handset, because the project depends on hardware security features those phones do not
      provide in the form it needs. Switching from a Samsung means buying a supported Pixel and
      moving your data to it, not converting the phone you have.
    </Paragraph>

    <SectionHeading id="samsung-specific" index="02">Inventory your Samsung-specific services</SectionHeading>
    <Paragraph>
      Samsung bundles services that live in Samsung&rsquo;s own apps and accounts. Each is a separate
      product with its own export options, so research each one before you assume anything moves.
    </Paragraph>
    <ComparisonTable
      caption="Samsung-specific services and what to do with each before moving to GrapheneOS"
      columns={['Service', 'What it holds', 'What to do']}
      rows={[
        ['Samsung Wallet', 'Cards, tickets, keys', 'No Android equivalent on GrapheneOS for tap-to-pay; remove cards, carry a physical card. Export what can be exported.'],
        ['Samsung Pass', 'Saved passwords', 'Export or sync to a standalone password manager first; do not rely on importing directly to the new phone'],
        ['Galaxy Watch', 'Fitness data, watch pairing', 'Will not pair with the Pixel. Export health data from Samsung Health if you want it'],
        ['Secure Folder', 'Isolated apps and files', 'Move anything you need out of it before the switch; it does not exist on GrapheneOS in that form (user profiles are the equivalent)'],
        ['Samsung Notes', 'Notes', 'Export to a format you can open elsewhere, or sync to a service with a web client'],
        ['SmartThings', 'Smart home devices', 'Move automations to the device makers&rsquo; own apps or another hub'],
        ['Samsung Cloud / account', 'Backups, synced data', 'Export what you need; then plan to close the account once everything is verified']
      ]}
    />

    <SectionHeading id="back-up-in-open-formats" index="03">Back up in formats you can verify</SectionHeading>
    <ul className="mb-6 space-y-3">
      <Bullet><strong className="text-text-primary">Contacts</strong> &mdash; export as a vCard (.vcf) file from the Contacts app, then check the file opens and contains the entries you expect.</Bullet>
      <Bullet><strong className="text-text-primary">Photos and videos</strong> &mdash; copy the DCIM folder to a computer or drive as plain image files; do not rely on a Samsung-only backup format.</Bullet>
      <Bullet><strong className="text-text-primary">Documents and downloads</strong> &mdash; copy the folders you care about.</Bullet>
      <Bullet><strong className="text-text-primary">SMS history</strong> &mdash; if you want it, export it to XML with a reputable tool before you reset; GrapheneOS&rsquo;s default messages app does not import Samsung backups.</Bullet>
      <Bullet><strong className="text-text-primary">WhatsApp</strong> &mdash; use the app&rsquo;s own chat transfer between the two phones; test with the Galaxy still in hand.</Bullet>
      <Bullet><strong className="text-text-primary">App-specific data</strong> &mdash; authenticator tokens, password vaults, note apps: use each app&rsquo;s own export and confirm you can import on the Pixel.</Bullet>
    </ul>
    <Paragraph>
      The rule throughout: a backup you have not opened and checked is not a backup.
    </Paragraph>

    <SectionHeading id="transfer-tools" index="04">What the transfer tools will and will not do</SectionHeading>
    <Paragraph>
      Google publishes <SourceLink href="https://support.google.com/android/answer/13761358?hl=en-GB">guidance on copying apps and data to a new Android phone</SourceLink>,
      and it is a useful reference. But those flows assume the setup tools and Google services of
      a stock Android phone. On GrapheneOS, with no Google services until you add them, the
      automatic cable or Wi-Fi transfer may not be available at all. Treat the Google guide as a
      description of what is possible, and plan to move data manually if the automatic route does
      not present itself.
    </Paragraph>
    <SubHeading id="what-moves">What moves, how, and how to prove it moved</SubHeading>
    <ComparisonTable
      caption="Common data types on a Samsung phone and the dependable way to move each to a GrapheneOS handset"
      columns={['Data', 'How it moves', 'Prove it moved by']}
      rows={[
        ['Contacts', 'Export to a .vcf file from the Samsung Contacts app, copy it over, import', 'The contact count matches, and a few names you rarely call are present'],
        ['Calendar', 'Account sync if you keep the account, or an .ics export', 'Spot-check a recurring event and something six months ahead'],
        ['Photos and videos', 'Copy over a cable, or through storage you control', 'File count matches; open a handful of recent and old items'],
        ['SMS', 'An export app that writes a file you keep, rather than a cloud service', 'Read a thread from two years ago'],
        ['WhatsApp', 'Its own chat transfer, run before you wipe the Galaxy', 'Open a chat with media and play a voice note'],
        ['Authenticator tokens', 'Export where the app supports it; otherwise re-enrol each account one at a time', 'Log in to each account on the new phone before the old one is reset'],
        ['Apps', 'Reinstall from the store or source you choose', 'Sign in to each; note which ones need Play services'],
        ['Samsung-specific items', 'SmartThings, Galaxy Watch and Samsung Cloud do not have a like-for-like home on GrapheneOS', 'Decide per item whether to replace, keep a Samsung device for it, or let it go']
      ]}
    />
    <Paragraph>
      The last two rows are where Samsung switchers lose time. Plan the authenticator move as its
      own task, on a day when you are not rushing, with every account&rsquo;s recovery route to hand.
    </Paragraph>
    <Paragraph>
      Samsung&rsquo;s <SourceLink href="https://www.samsung.com/uk/support/mobile-devices/how-do-i-switch-my-android-device/">Smart Switch</SourceLink>{' '}
      guidance is written for moving <em>to a Samsung phone</em>. It is not a universal transfer
      tool, and you should not expect it to move your data into a GrapheneOS phone. Use it if
      you are going the other way, from a Pixel to a Galaxy.
    </Paragraph>

    <SectionHeading id="google-account" index="05">Your Google account, and apps you bought</SectionHeading>
    <Paragraph>
      Samsung phones come with Google services built in, so you almost certainly have a Google
      account with Play Store purchases and perhaps Google Photos, Gmail and Google Drive attached
      to it. GrapheneOS does not make that account disappear, and it does not force you to use
      it. You have a genuine choice, which is worth making deliberately rather than by default:
    </Paragraph>
    <ComparisonTable
      caption="What to do with your Google account when moving from Samsung to GrapheneOS"
      columns={['If you…', 'Then']}
      rows={[
        ['Want to keep Play Store purchases and Google apps', 'Install sandboxed Google Play in your main profile and sign in. Your purchases and installed apps are available again; Google apps collect what Google apps collect'],
        ['Want to keep only a few Google apps', 'Install sandboxed Play in a separate user profile with just those apps, and keep the main profile Google-free. User profiles keep their apps and data separate'],
        ['Want nothing to do with Google', 'Do not install sandboxed Play. Your Play purchases stay attached to the account but are not accessible on the phone. Find alternatives from F-Droid or Aurora Store'],
        ['Have Google Photos as your only photo backup', 'Export the library first, or decide to keep using it via sandboxed Play. Do not assume it transfers any other way']
      ]}
    />
    <Paragraph>
      One clarification people often need: apps you bought on the Play Store are licensed to the
      account, not the phone, so they can be installed again on the Pixel if you sign in with
      sandboxed Play. Apps you bought from Samsung&rsquo;s Galaxy Store are licensed to your Samsung
      account and have no equivalent on the Pixel; check each one for a Play Store or web
      version. <ArticleLink to="/blog/grapheneos-user-profiles">User profiles</ArticleLink> explains
      how the separate-profile arrangement works.
    </Paragraph>

    <SectionHeading id="the-switch" index="06">The switch, in order</SectionHeading>
    <NumberedSteps>
      <NumberedStep lead="Prepare the Pixel">with GrapheneOS using the <SourceLink href="https://grapheneos.org/install/web">official installer</SourceLink>, or buy it prepared.</NumberedStep>
      <NumberedStep lead="Verify the installation">first (<ArticleLink to="/blog/verify-preinstalled-grapheneos-phone">how</ArticleLink>).</NumberedStep>
      <NumberedStep lead="Reinstall apps from official sources">only: F-Droid, Aurora Store, or sandboxed Play for the apps that need it. Never from an unknown store.</NumberedStep>
      <NumberedStep lead="Restore your password manager and authenticator first">using the exports you made.</NumberedStep>
      <NumberedStep lead="Copy your files, photos and contacts across">and confirm they are all present.</NumberedStep>
      <NumberedStep lead="Recover banking and two-factor through each app&rsquo;s own flow">with the Galaxy still able to receive codes.</NumberedStep>
      <NumberedStep lead="Move the SIM or set up the eSIM">following your carrier&rsquo;s instructions, and check calls, texts and data.</NumberedStep>
    </NumberedSteps>

    <SectionHeading id="acceptance-checklist" index="07">Keep the Galaxy until this passes</SectionHeading>
    <ComparisonTable
      caption="Functional acceptance checklist before resetting the Samsung"
      columns={['Check', 'Passes when']}
      rows={[
        ['Calls and texts', 'Made and received on the Pixel with your SIM'],
        ['Mobile data', 'Browses on cellular; reconnects after losing signal'],
        ['Password manager', 'Vault opens and unlocks on the Pixel'],
        ['Authenticator', 'Every token present and generating valid codes'],
        ['Banking apps', 'Log in, pay, add a payee, receive a code'],
        ['Photos and files', 'Counts and spot-checks match the Galaxy'],
        ['Contacts', 'Count matches; no lost entries'],
        ['Messaging', 'Chats moved; notifications arrive after idle'],
        ['Car / watch', 'Paired and working, if you use them']
      ]}
    />
    <Paragraph>
      Once every line passes, reset the Galaxy securely following Samsung&rsquo;s instructions and
      remove your Samsung account and Google account from it first. Only then sell or pass it on.
    </Paragraph>
    <Paragraph>
      For the wider context,{' '}
      <ArticleLink to="/blog/grapheneos-vs-android">GrapheneOS vs Android</ArticleLink>{' '}
      explains what changes from a stock phone,{' '}
      <ArticleLink to="/blog/switching-from-iphone-to-grapheneos">the iPhone checklist</ArticleLink>{' '}
      covers the other common starting point, and{' '}
      <ArticleLink to="/blog/grapheneos-user-profiles">user profiles</ArticleLink> explains what
      replaces Secure Folder.
    </Paragraph>

    <BlogPostCTA />

    <FactFile
      updated="2026-12-15"
      reviewedBy="Graphene Security editorial; Samsung and Google transfer guidance quoted from their support pages; GrapheneOS device support from the FAQ"
      versions="Samsung UK Smart Switch guidance, Android Help transfer guidance, grapheneos.org/faq and usage; as published 15 December 2026. No migration was performed by us."
      sources={[
        { href: 'https://www.samsung.com/uk/support/mobile-devices/how-do-i-switch-my-android-device/', label: 'Samsung Smart Switch guidance' },
        { href: 'https://support.google.com/android/answer/13761358?hl=en-GB', label: 'Android transfer guidance' },
        { href: 'https://grapheneos.org/faq', label: 'GrapheneOS supported devices' },
        { href: 'https://grapheneos.org/usage', label: 'GrapheneOS usage' }
      ]}
    />
  </article>
);

export default SwitchingFromSamsungToGrapheneOSPost;
