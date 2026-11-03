
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiSun, FiArrowRight, FiArrowUp } from 'react-icons/fi';

export function SiteFooter({ portalHref = '/login' }: { portalHref?: string }) {
  return <L as="footer" className="site-footer"><L as="div" className="public-container">
    <L as="div" className="site-footer-main"><L as="div" className="site-footer-brand"><Link href="/" className="public-brand" aria-label="SolarAgent Pro home"><FiSun aria-hidden="true" />SolarAgent<L as="span">Pro</L></Link><L as="p">Plan your energy project.<L as="br" />Find the equipment to bring it together.</L><Link href="/contact" className="footer-contact-link">Discuss your project <FiArrowRight aria-hidden="true" /></Link></L>
      <L as="nav" aria-label="Footer explore"><L as="h2">Explore</L><Link href="/">Home</Link><Link href="/about">About us</Link><Link href="/project-types">Project types</Link><Link href="/equipments">Equipment & categories</Link></L>
      <L as="nav" aria-label="Footer support"><L as="h2">Get started</L><Link href="/how-we-work">How we work</Link><Link href="/contact">Contact us</Link><Link href={portalHref}>Your workspace</Link><Link href="/signup">Create an account</Link></L>
    </L>
    <L as="div" className="site-footer-bottom"><L as="span">© {new Date().getFullYear()} SolarAgent Pro</L><L as="span" className="footer-location">Bangladesh · Prices in BDT</L><L as="a" href="#site-top">Back to top <FiArrowUp aria-hidden="true" /></L></L>
  </L></L>;
}
