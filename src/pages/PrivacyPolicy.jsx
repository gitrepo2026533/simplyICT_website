import { useEffect, useState } from 'react'
import { BlurText, Eyebrow, Reveal, ScrollProgress } from '../components/ui'
import { CTA } from '../sections/CTAFooter'
import { CONTACT } from '../data/content'

/* ─────────────────────────────────────────────────────────────
   Privacy Policy — content mirrors simplyict.com.au/privacy-policy.
   Deliberately no photo hero: a legal page opens straight on the
   text, with a sticky contents rail beside it on large screens.
   ───────────────────────────────────────────────────────────── */

const OAIC = 'https://www.oaic.gov.au'

/* Each section: an id for the contents rail, a short nav label, the heading,
   and body paragraphs (strings) / bullet lists ({ list: [...] }). */
const SECTIONS = [
  {
    id: 'who-we-are',
    nav: 'Who we are',
    title: 'Who we are',
    body: [
      'Simply ICT (“we”, “us”) provides managed IT services, web design and hosting, and hardware and infrastructure services to Australian businesses. We are bound by the Australian Privacy Principles under the Privacy Act 1988 (Cth).',
    ],
  },
  {
    id: 'what-we-collect',
    nav: 'What we collect',
    title: 'What we collect',
    body: [
      'We collect information you give us — such as your name, business name, email address, phone number and the details of your enquiry or service request. We may also collect technical information needed to support your systems, and standard website usage data (such as pages visited).',
    ],
  },
  {
    id: 'how-we-use-it',
    nav: 'How we use it',
    title: 'How we use it',
    body: [
      'We use your information to respond to enquiries, deliver and invoice our services, provide support, meet legal obligations and improve our website and services. We do not sell your personal information.',
    ],
  },
  {
    id: 'sharing',
    nav: 'Sharing',
    title: 'Sharing',
    body: [
      'We only disclose personal information where needed to deliver our services (for example, to our hosting or software providers), where you ask us to, or where the law requires it. The contact form uses Google reCAPTCHA to detect automated submissions. Google may process device and browser information for this purpose, including outside Australia, under its privacy terms.',
    ],
  },
  {
    id: 'security',
    nav: 'Security',
    title: 'Security',
    body: [
      'We take reasonable steps to protect personal information from misuse, interference, loss and unauthorised access — including secure systems, access controls and staff training.',
    ],
  },
  {
    id: 'cookies',
    nav: 'Cookies & analytics',
    title: 'Cookies & analytics',
    body: [
      'Our website uses Google Tag Manager and Google Analytics to understand how visitors use the site, such as which pages are viewed, approximate location, and device and browser type. These tools use cookies and may process data outside Australia under Google\u2019s privacy terms. We do not send the contents of our contact form to analytics.',
      'You can disable cookies in your browser, or opt out of Google Analytics using Google\u2019s browser add-on at tools.google.com/dlpage/gaoptout.',
    ],
  },
  {
    id: 'access-correction',
    nav: 'Access & correction',
    title: 'Access & correction',
    body: [
      'You can ask us for access to the personal information we hold about you, or ask us to correct it. We will respond within a reasonable period.',
    ],
  },
  {
    id: 'complaints',
    nav: 'Complaints',
    title: 'Complaints',
    body: [
      `If you have a concern about your privacy, contact us at ${CONTACT.email}.`,
      { oaic: true },
    ],
  },
  {
    id: 'contact-details',
    nav: 'Contact',
    title: 'Contact',
    body: [{ contact: true }],
  },
]

const RAIL = SECTIONS.map(({ id, nav }) => ({ id, nav }))

/* ───────── Contents rail ───────── */
function Contents({ active }) {
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted">On this page</p>
      <ul className="mt-4 space-y-0.5 border-l border-line">
        {RAIL.map(({ id, nav }) => {
          const on = active === id
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={on ? 'true' : undefined}
                className={`-ml-px block border-l-2 py-1.5 pl-4 text-[14.5px] transition-[color,border-color] duration-300 ${
                  on ? 'border-brand-blue font-semibold text-ink' : 'border-transparent text-muted hover:border-ink/20 hover:text-ink'
                }`}
              >
                {nav}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function useActiveSection() {
  const [active, setActive] = useState(RAIL[0].id)
  useEffect(() => {
    const els = RAIL.map(({ id }) => document.getElementById(id)).filter(Boolean)
    if (!els.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '-140px 0px -60% 0px', threshold: 0 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return active
}

/* ───────── Body copy ───────── */
function Paragraph({ block }) {
  if (typeof block === 'string') {
    return <p className="mt-4 text-[16.5px] leading-[1.75] text-muted">{block}</p>
  }
  if (block.oaic) {
    return (
      <p className="mt-4 text-[16.5px] leading-[1.75] text-muted">
        If we cannot resolve your concern, you may complain to the Office of the Australian Information Commissioner (
        <a href={OAIC} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-deep underline-offset-4 hover:underline">
          oaic.gov.au
        </a>
        ).
      </p>
    )
  }
  if (block.contact) {
    return (
      <p className="mt-4 text-[16.5px] leading-[1.75] text-muted">
        Questions about this policy: Simply ICT, North Lakes QLD 4509,{' '}
        <a href={`mailto:${CONTACT.email}`} className="font-semibold text-brand-deep underline-offset-4 hover:underline">{CONTACT.email}</a>,{' '}
        <a href={CONTACT.phoneHref} className="font-semibold text-brand-deep underline-offset-4 hover:underline">{CONTACT.phone}</a>.
      </p>
    )
  }
  return (
    <ul className="mt-4 space-y-3">
      {block.list.map((item) => (
        <li key={item} className="flex gap-3 text-[16.5px] leading-[1.75] text-muted">
          <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Section({ section, index }) {
  const { id, title, body } = section
  return (
    <section id={id} className="scroll-mt-32 border-t border-line pt-9 first:border-t-0 first:pt-0">
      <Reveal>
        <span className="text-[13px] font-semibold tabular-nums text-muted">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h2 className="text-[25px] font-semibold tracking-[-0.03em] text-ink md:text-[29px]">{title}</h2>
        {body.map((block, i) => (
          <Paragraph key={i} block={block} />
        ))}
      </Reveal>
    </section>
  )
}

export default function PrivacyPolicy() {
  const active = useActiveSection()

  return (
    <>
      <ScrollProgress />

      {/* intro — no photo banner, just the title, clear of the fixed navbar */}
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
            <span className="text-ink">Privacy Policy</span>
          </nav>

          <Eyebrow className="mt-7">Legal</Eyebrow>
          <BlurText
            as="h1"
            text="Privacy Policy"
            className="h-display mt-4 text-[40px] sm:text-[52px] xl:text-[60px]"
          />
        </div>
      </section>

      {/* policy */}
      <section className="bg-white pb-20 md:pb-28">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16 xl:gap-24">
            <Contents active={active} />
            <div className="max-w-[720px]">
              <div className="space-y-9">
                {SECTIONS.map((section, index) => (
                  <Section key={section.id} section={section} index={index} />
                ))}
              </div>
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
