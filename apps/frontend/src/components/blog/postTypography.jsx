import { Link } from 'react-router-dom';

// Shared long-form typography for blog posts. Every post component in
// src/components/blog/ uses these so the whole section reads as one voice —
// terminal-styled section numbers, cyan bullet markers, the closing CTA pair.

export const SectionHeading = ({ id, index, children }) => (
  <h2
    id={id}
    className="group mt-14 mb-6 flex items-baseline gap-3 font-heading text-2xl sm:text-3xl font-bold text-text-primary tracking-tight"
  >
    <span className="font-mono text-sm text-cyan-400/70 tracking-widest">{index}</span>
    <span className="border-b-2 border-transparent group-hover:border-cyan-400/40 transition-colors duration-200">
      {children}
    </span>
  </h2>
);

export const Paragraph = ({ children }) => (
  <p className="mb-6 text-lg leading-relaxed text-text-secondary">{children}</p>
);

export const Bullet = ({ children }) => (
  <li className="flex items-start gap-3 mb-3">
    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-cyan-400 flex-shrink-0"></span>
    <span className="leading-relaxed text-text-secondary">{children}</span>
  </li>
);

// Numbered how-to steps — list-inside decimal markers with cyan numbering.
export const NumberedSteps = ({ children }) => (
  <ol className="mb-6 space-y-3 list-decimal list-inside marker:font-mono marker:text-cyan-400">
    {children}
  </ol>
);

export const NumberedStep = ({ lead, children }) => (
  <li className="pl-1 leading-relaxed text-text-secondary">
    {lead ? <strong className="text-text-primary">{lead}</strong> : null}
    {lead && children ? ' ' : null}
    {children}
  </li>
);

// Yellow callout for warnings — same treatment as the flash service page's
// "Before you send your device" block.
export const WarningCallout = ({ title, children }) => (
  <div className="mb-6 p-5 bg-yellow-400/10 border border-yellow-400/30 rounded-lg">
    <h3 className="text-sm font-heading font-semibold text-yellow-400 uppercase tracking-wider mb-3 flex items-center gap-2">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      {title}
    </h3>
    <ul className="space-y-2 text-sm text-text-secondary">{children}</ul>
  </div>
);

export const SubHeading = ({ id, children }) => (
  <h3 id={id} className="mt-8 mb-3 font-heading text-xl font-semibold text-text-primary scroll-mt-24">
    {children}
  </h3>
);

// Citation to a primary source, placed beside the claim it supports (brief
// rule 1: "Link to the exact supporting source beside important claims").
export const SourceLink = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer nofollow"
    className="text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded"
  >
    {children}
  </a>
);

// Comparison table. Horizontally scrollable on phones rather than collapsing.
// `caption` is required for accessibility (screen readers name the table).
export const ComparisonTable = ({ caption, columns, rows }) => (
  <div className="mb-8 overflow-x-auto rounded-lg border border-border-subtle">
    <table className="w-full min-w-[640px] border-collapse text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="bg-bg-elevated font-mono text-xs uppercase tracking-wider text-text-secondary">
          {columns.map((c) => (
            <th key={c} scope="col" className="px-4 py-3">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-t border-border-subtle align-top">
            {row.map((cell, j) =>
              j === 0 ? (
                <th key={j} scope="row" className="px-4 py-3 font-semibold text-text-primary">{cell}</th>
              ) : (
                <td key={j} className="px-4 py-3 text-text-secondary">{cell}</td>
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// Mandatory disclosure (brief rule 2): independent retailer, commercial
// interest, not the GrapheneOS project. Rendered once per article, near the
// top so a reader sees it before any recommendation.
export const RetailerDisclosure = () => (
  <aside
    data-testid="retailer-disclosure"
    className="mb-8 p-4 rounded-lg border border-border-subtle bg-bg-elevated/60 text-sm text-text-secondary"
  >
    <p>
      <strong className="text-text-primary">Disclosure.</strong>{' '}
      Graphene Security is an independent UK retailer of Google Pixel phones with GrapheneOS
      pre-installed, operated by Privacy Store Ltd. We are not affiliated with, endorsed by or
      operated by the GrapheneOS project, and we earn money from the products discussed here.
      GrapheneOS itself is free and open source; every factual claim below links to its primary
      source so you can check it yourself.
    </p>
  </aside>
);

// Provenance record (brief rule 6): who wrote/checked it, when it last
// changed meaningfully, and which versions the facts were read against.
export const FactFile = ({ author = 'Dennis Opaco', updated, reviewedBy, versions, sources }) => (
  <section
    data-testid="fact-file"
    aria-labelledby="fact-file-heading"
    className="mt-12 p-5 rounded-lg border border-border-subtle text-sm text-text-secondary"
  >
    <h3 id="fact-file-heading" className="mb-3 font-heading font-semibold text-text-primary uppercase tracking-wider text-xs">
      About this article
    </h3>
    <dl className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-x-6 gap-y-2">
      <dt className="font-mono text-xs uppercase tracking-wider text-text-muted">Author</dt>
      <dd>{author}</dd>
      <dt className="font-mono text-xs uppercase tracking-wider text-text-muted">Reviewed by</dt>
      <dd>{reviewedBy}</dd>
      <dt className="font-mono text-xs uppercase tracking-wider text-text-muted">Last meaningful update</dt>
      <dd><time dateTime={updated}>{updated}</time></dd>
      <dt className="font-mono text-xs uppercase tracking-wider text-text-muted">Facts checked against</dt>
      <dd>{versions}</dd>
    </dl>
    {sources && sources.length > 0 && (
      <>
        <h4 className="mt-4 mb-2 font-mono text-xs uppercase tracking-wider text-text-muted">Sources</h4>
        <ul className="space-y-1">
          {sources.map((s) => (
            <li key={s.href}>
              <SourceLink href={s.href}>{s.label}</SourceLink>
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);

// In-site link to another article in this programme (editorial cross-link).
export const ArticleLink = ({ to, children }) => (
  <Link
    to={to}
    className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded"
  >
    {children}
  </Link>
);

// Closing CTA pair every post ends with — storefront + flash service.
export const BlogPostCTA = ({
  primaryLabel = 'Secure Your Phone Today',
  secondaryLabel = 'Learn About Our Flash Service'
}) => (
  <div data-testid="blog-post-cta" className="flex flex-col sm:flex-row gap-4 p-6 rounded-lg border border-cyan-400/20 bg-gradient-to-br from-cyan-400/5 to-matrix-400/5">
    <Link
      to="/products"
      className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-gradient-to-r from-cyan-400 to-matrix-400 text-text-on-accent font-heading font-semibold text-sm uppercase tracking-wider hover:shadow-glow-cyan transition-all duration-200"
    >
      {primaryLabel}
    </Link>
    <Link
      to="/flash-service"
      className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-cyan-400/40 text-cyan-400 font-heading font-semibold text-sm uppercase tracking-wider hover:bg-cyan-400/10 transition-all duration-200"
    >
      {secondaryLabel}
    </Link>
  </div>
);
