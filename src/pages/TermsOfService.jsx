import { BlurText, Eyebrow, Reveal, ScrollProgress } from '../components/ui'
import { CTA } from '../sections/CTAFooter'
import { CONTACT } from '../data/content'

const SECTIONS = [
  {
    id: 'about-these-terms',
    title: 'About these terms',
    body: 'These terms apply to services provided by Simply ICT, including managed IT support, web design and development, hosting and maintenance, SEO, hardware supply and infrastructure services. Each engagement may be confirmed by a written quote or agreement that adds specific details.',
  },
  {
    id: 'quotes-agreements',
    title: 'Quotes & agreements',
    body: 'Work is delivered under the details in your quote or service agreement. Any changes to scope will be agreed in writing before they are performed.',
  },
  {
    id: 'your-responsibilities',
    title: 'Your responsibilities',
    body: 'You agree to provide reasonable access to systems and information needed to deliver the services, and to keep your account credentials secure and up to date.',
  },
  {
    id: 'payments',
    title: 'Payments',
    body: 'Fees are as set out in your quote or agreement. Invoices are payable as specified; services may be paused if an account falls overdue.',
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual property',
    body: 'Content and materials you provide remain yours. Custom work we create for you — such as website designs — is licensed to you on completion of payment for the relevant work.',
  },
  {
    id: 'third-party-services',
    title: 'Third-party services',
    body: 'Some services (for example hosting, software licences or payment gateways) are supplied by third parties under their own terms. We will point you to those terms where relevant.',
  },
  {
    id: 'liability',
    title: 'Liability',
    body: 'To the extent permitted by law, our liability is limited to the fees paid for the service concerned. Nothing in these terms excludes rights you have under the Australian Consumer Law.',
  },
  {
    id: 'termination',
    title: 'Termination',
    body: 'Either party may end an ongoing service arrangement with reasonable notice as set out in your agreement. We will hand over your data and systems in an orderly way.',
  },
  {
    id: 'governing-law',
    title: 'Governing law',
    body: 'These terms are governed by the laws of Queensland, Australia.',
  },
]

function Contents() {
  const sections = [...SECTIONS, { id: 'contact', title: 'Contact' }]
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted">On this page</p>
      <ul className="mt-4 space-y-0.5 border-l border-line">
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-[14.5px] text-muted transition-colors hover:border-ink/20 hover:text-ink">
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function TermsOfService() {
  return (
    <>
      <ScrollProgress />
      <section id="top" className="relative overflow-hidden bg-white pb-12 pt-32 md:pb-16 md:pt-40">
        <div
          className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full opacity-70 blur-3xl"
          aria-hidden="true"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,.14), transparent 70%)' }}
        />
        <div className="container-site relative">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <a href="/" className="underline-offset-4 hover:text-ink hover:underline">Home</a>
            <span className="px-2 text-ink/25">/</span>
            <span className="text-ink">Terms of Service</span>
          </nav>
          <Eyebrow className="mt-7">Legal</Eyebrow>
          <BlurText as="h1" text="Terms of Service" className="h-display mt-4 text-[40px] sm:text-[52px] xl:text-[60px]" />
        </div>
      </section>

      <section className="bg-white pb-20 md:pb-28">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16 xl:gap-24">
            <Contents />
            <div className="max-w-[720px] space-y-9">
              {SECTIONS.map((section, index) => (
                <section key={section.id} id={section.id} className="scroll-mt-32 border-t border-line pt-9 first:border-t-0 first:pt-0">
                  <Reveal>
                    <span className="text-[13px] font-semibold tabular-nums text-muted">{String(index + 1).padStart(2, '0')}</span>
                    <h2 className="mt-3 text-[25px] font-semibold tracking-[-0.03em] text-ink md:text-[29px]">{section.title}</h2>
                    <p className="mt-4 text-[16.5px] leading-[1.75] text-muted">{section.body}</p>
                  </Reveal>
                </section>
              ))}
              <section id="contact" className="scroll-mt-32 border-t border-line pt-9">
                <Reveal>
                  <span className="text-[13px] font-semibold tabular-nums text-muted">10</span>
                  <h2 className="mt-3 text-[25px] font-semibold tracking-[-0.03em] text-ink md:text-[29px]">Contact</h2>
                  <p className="mt-4 text-[16.5px] leading-[1.75] text-muted">
                    Simply ICT, North Lakes QLD 4509,{' '}
                    <a href={`mailto:${CONTACT.email}`} className="font-semibold text-brand-deep underline-offset-4 hover:underline">{CONTACT.email}</a>,{' '}
                    <a href={CONTACT.phoneHref} className="font-semibold text-brand-deep underline-offset-4 hover:underline">{CONTACT.phone}</a>.
                  </p>
                </Reveal>
              </section>
            </div>
          </div>
        </div>
      </section>

      <CTA
        title="Questions about this page?"
        sub="Contact us and we’ll be happy to explain."
        primaryLabel="Contact us"
        primaryHref="/contact-us"
      />
    </>
  )
}
