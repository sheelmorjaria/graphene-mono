import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  buildCatalogueModel,
  buildComparisonTable,
  splitBudgetPremium,
  catalogFacts,
  summarizeModel
} from '../utils/catalogueData';
import { SUPPORT_STATUS_EXPERIMENTAL, SUPPORT_SOURCE_URL, SUPPORT_LABEL } from '../utils/deviceSupport';

// GEO content below the product catalogue (Phase Two brief, Priority 3):
// comparison table, buying guide, budget vs premium, security-support
// explanation, purchasing FAQs, independent-retailer disclosure and
// contextual links. Every price, date and availability statement is
// generated from the products prop — nothing per-model is hard-coded, and
// nothing here claims reviews, ratings, customer numbers or guarantees.

const gbp = (n) => `£${Number(n).toFixed(0)}`;

const priceCell = (m) => {
  if (m.soldOut) return '—';
  if (!m.buyablePrice) return '—';
  const { min, max } = m.buyablePrice;
  return min === max ? gbp(min) : `${gbp(min)}–${gbp(max)}`;
};

const availabilityLabel = (m) =>
  m.soldOut ? 'Out of stock' : m.availability === 'low_stock' ? 'Low stock' : 'In stock';

const H3 = ({ id, children }) => (
  <h3 id={id} className="font-heading mt-8 mb-3 text-xl font-semibold text-text-primary">{children}</h3>
);

const SourceLink = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
  >
    {children}
  </a>
);

const ComparisonTable = ({ products }) => {
  const rows = buildComparisonTable(products);
  if (!rows.length) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border-subtle">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm" aria-label="Compare GrapheneOS phones">
        <caption className="sr-only">
          GrapheneOS phone models compared by price, storage, colours, grades, security-update window, GrapheneOS support status and availability
        </caption>
        <thead>
          <tr className="bg-bg-elevated font-mono text-xs uppercase tracking-wider text-text-secondary">
            <th scope="col" className="px-4 py-3">Model</th>
            <th scope="col" className="px-4 py-3">Price</th>
            <th scope="col" className="px-4 py-3">Storage</th>
            <th scope="col" className="px-4 py-3">Colours</th>
            <th scope="col" className="px-4 py-3">Grades</th>
            <th scope="col" className="px-4 py-3">Security updates until</th>
            <th scope="col" className="px-4 py-3">GrapheneOS status</th>
            <th scope="col" className="px-4 py-3">Availability</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id || m.baseModel} className="border-t border-border-subtle align-top hover:bg-bg-elevated/60">
              <th scope="row" className="px-4 py-3 font-semibold text-text-primary">
                <Link to={m.url} className="text-cyan-400 hover:text-matrix-400 hover:underline focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded">
                  {m.display}
                </Link>
              </th>
              <td className="px-4 py-3 font-mono text-text-primary">{priceCell(m)}</td>
              <td className="px-4 py-3 text-text-secondary">{m.storage.join(', ') || '—'}</td>
              <td className="px-4 py-3 text-text-secondary">{m.colours.length}</td>
              <td className="px-4 py-3 text-text-secondary">{m.conditions.join(', ') || '—'}</td>
              <td className="px-4 py-3 text-text-secondary">{m.supportEnd || '—'}</td>
              <td className="px-4 py-3">
                {m.supportStatus === SUPPORT_STATUS_EXPERIMENTAL ? (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-400/10 px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-amber-300">
                    <SourceLink href={SUPPORT_SOURCE_URL}>Experimental</SourceLink>
                  </span>
                ) : (
                  <span className="font-mono text-xs uppercase tracking-wider text-matrix-400">Stable</span>
                )}
              </td>
              <td className={`px-4 py-3 font-mono text-xs uppercase tracking-wider ${m.soldOut ? 'text-red-400' : 'text-matrix-400'}`}>
                {availabilityLabel(m)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ModelSummaries = ({ models }) => (
  <ul className="mt-3 space-y-2">
    {models.map((m) => (
      <li key={m.baseModel} className="text-sm text-text-secondary">
        <Link to={m.url} className="font-semibold text-text-primary hover:text-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded">
          {m.display}
        </Link>
        {' — '}{summarizeModel(m)}
      </li>
    ))}
  </ul>
);

const FAQS = [
  {
    q: 'Do GrapheneOS phones work with UK banking apps?',
    a: 'Many do, but not all. GrapheneOS offers an optional sandboxed Google Play service that lets apps which depend on Google Play Services run without those services having system privileges. Some UK banks also rely on Play Integrity attestation, which GrapheneOS does not pass by design. Check your bank or app before buying; we cannot guarantee that any specific app will work.'
  },
  {
    q: 'What condition are the handsets in?',
    a: 'Phones are graded Excellent, Good or Fair for cosmetic condition. Every handset is a used or refurbished genuine Google Pixel that we install GrapheneOS on, verify and re-lock before dispatch. None are sold as new.'
  },
  {
    q: 'What is the difference between the manufacturer support window and GrapheneOS support?',
    a: `The date shown with each phone is the ${SUPPORT_LABEL.toLowerCase()} — how long Google commits to shipping firmware and device-support code. GrapheneOS can only patch what the manufacturer keeps supporting, so its full security support depends on that window. Separately, GrapheneOS classifies each device as stable or experimental depending on the project’s own release status for it.`
  },
  {
    q: 'Which Pixel 11 models are supported by GrapheneOS?',
    a: 'GrapheneOS currently lists the Pixel 11, 11 Pro, 11 Pro XL and 11 Pro Fold as experimental. We sell them with that status shown clearly and ask you to acknowledge it before purchase. Check the GrapheneOS site for the current status.'
  },
  {
    q: 'How long is delivery, and can I return a phone?',
    a: 'Phones are prepared to order, typically within 3–5 days, then shipped by Royal Mail Special Delivery (insured, next working day) in the UK. You have 28 days from delivery to return a hardware purchase. See our shipping and refund pages for full terms.'
  },
  {
    q: 'Can I install GrapheneOS on a Pixel myself instead?',
    a: 'Yes. GrapheneOS is free and the project publishes an official web installer. Our flashing service exists for people who would rather not do it themselves; you are paying for the installation and insured return, not for the operating system.'
  },
  {
    q: 'Is a phone with GrapheneOS anonymous?',
    a: 'No. GrapheneOS removes Google’s pre-installed services and hardens the operating system, but your mobile network, apps you install and the services you sign in to can still identify you. Treat it as a privacy improvement, not anonymity.'
  }
];

const CatalogueGuide = ({ products = [] }) => {
  const models = (products || []).map(buildCatalogueModel);
  const facts = catalogFacts(products || []);
  const buyable = models.filter((m) => !m.soldOut && m.buyablePrice);
  const { budget, premium } = splitBudgetPremium(models);
  const experimental = models.filter((m) => m.experimental);

  return (
    <section aria-labelledby="catalogue-guide-heading" className="mt-16 space-y-4 text-text-secondary" data-testid="catalogue-guide">
      <h2 id="catalogue-guide-heading" className="font-display text-2xl md:text-3xl font-bold text-cyan-400 uppercase tracking-wider">
        GrapheneOS Phone Buying Guide
      </h2>
      <p className="max-w-3xl">
        {facts.totalModels} Pixel models, from {facts.inStockModels} with stock today
        {facts.minPrice != null && facts.maxPrice != null && <> — {gbp(facts.minPrice)} to {gbp(facts.maxPrice)}</>}
        {facts.storageTiers.length > 0 && <>, in {facts.storageTiers.join(', ')} storage</>}.
        {' '}Every price below is generated from the configurations currently listed above.
      </p>

      <H3 id="compare-grapheneos-phones">Compare GrapheneOS phones</H3>
      <p className="max-w-3xl">
        Prices are the range across configurations that can be bought now. A model marked out of stock has no buyable configuration today.
        {' '}Security-update dates are the {SUPPORT_LABEL.toLowerCase()}.
      </p>
      <ComparisonTable products={products} />

      <H3 id="each-model-explained">Each model, briefly</H3>
      <ModelSummaries models={models} />

      <H3 id="budget-vs-premium">Budget or premium: how to choose</H3>
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="budget-heading" className="card p-5">
          <h4 id="budget-heading" className="font-heading text-lg font-semibold text-text-primary mb-2">Budget picks</h4>
          <p className="text-sm mb-3">
            {budget.length
              ? `Under the catalogue median of ${gbp(splitBudgetPremium(models).median)}: the cheapest way into GrapheneOS. Expect smaller storage tiers and a shorter remaining security-update window, so check the end date before buying.`
              : 'No buyable models under the catalogue median right now.'}
          </p>
          {budget.length > 0 && <ModelSummaries models={budget.slice(0, 3)} />}
        </section>
        <section aria-labelledby="premium-heading" className="card p-5">
          <h4 id="premium-heading" className="font-heading text-lg font-semibold text-text-primary mb-2">Premium picks</h4>
          <p className="text-sm mb-3">
            {premium.length
              ? 'At or above the catalogue median: the longest remaining security-update windows, larger storage tiers and the newest hardware.'
              : 'No models at or above the catalogue median right now.'}
            {experimental.length > 0 && ' Note that the newest models are currently experimental on GrapheneOS (see the table).'}
          </p>
          {premium.length > 0 && <ModelSummaries models={premium.slice(-3).reverse()} />}
        </section>
      </div>

      <H3 id="security-updates-explained">Manufacturer security updates, explained</H3>
      <div className="max-w-3xl space-y-2">
        <p>
          Google publishes a minimum guaranteed update period for each Pixel — seven years from launch for the Pixel 8 generation onwards.
          That is how long the manufacturer commits to shipping firmware and device-support code. GrapheneOS builds on that code, so its ability to
          keep a phone fully patched depends on the manufacturer keeping that commitment. The date on each phone is the end of that minimum
          guarantee, not a promise that updates stop then; Pixels sometimes receive updates for longer, but it should not be planned around.
        </p>
        <p>
          Whether GrapheneOS itself is stable on a device is a separate question. A phone can have years of manufacturer support left while
          GrapheneOS support is still classed experimental. We show both facts. The official table of end dates is at{' '}
          <SourceLink href={SUPPORT_SOURCE_URL}>grapheneos.org</SourceLink>.
        </p>
        {buyable.length > 0 && (
          <p>
            Of the models with stock today, the longest remaining window is {buyable.reduce((a, b) => ((a.launchYear || 0) < (b.launchYear || 0) ? b : a)).display}
            {' '}({buyable.reduce((a, b) => ((a.launchYear || 0) < (b.launchYear || 0) ? b : a)).supportEnd}).
          </p>
        )}
      </div>

      <H3 id="purchasing-questions">Frequently asked purchasing questions</H3>
      <dl className="max-w-3xl space-y-4">
        {FAQS.map((f) => (
          <div key={f.q}>
            <dt className="font-semibold text-text-primary">{f.q}</dt>
            <dd className="mt-1">{f.a}</dd>
          </div>
        ))}
      </dl>

      <H3 id="about-the-retailer">About the retailer</H3>
      <p className="max-w-3xl">
        Graphene Security is an independent UK retailer of Google Pixel phones with GrapheneOS pre-installed, operated by Privacy Store Ltd.
        {' '}We are not affiliated with, endorsed by or operated by the GrapheneOS project. GrapheneOS itself is free and open source;
        {' '}you are paying for the handset, the installation and the verification, not for the operating system.
      </p>

      <H3 id="where-to-next">Where to next</H3>
      <ul className="max-w-3xl list-disc space-y-1 pl-5">
        <li><Link to="/flash-service" className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400">GrapheneOS installation service</Link> — already own a Pixel? We flash, verify and return it by insured delivery.</li>
        <li><SourceLink href="https://grapheneos.org/install/web">Official GrapheneOS installation guide</SourceLink> and the <SourceLink href="https://grapheneos.org/faq">GrapheneOS FAQ</SourceLink> — the project’s own documentation.</li>
        <li><Link to="/refunds" className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400">Warranty, returns and refunds</Link> — the 28-day return window and what it covers.</li>
        <li><Link to="/blog/why-choose-grapheneos" className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400">Why choose GrapheneOS</Link> and <Link to="/blog/duress-pin-grapheneos" className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400">the duress PIN guide</Link> — further reading.</li>
      </ul>
    </section>
  );
};

CatalogueGuide.propTypes = { products: PropTypes.array };

export default CatalogueGuide;
