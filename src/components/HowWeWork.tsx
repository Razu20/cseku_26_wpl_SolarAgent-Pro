'use client';

import { LocaleElement as L } from '../i18n/LocaleProvider';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiArrowRight, FiCheck, FiPlus, FiShield, FiLayers, FiTool } from 'react-icons/fi';
import { CinematicVideo } from './CinematicVideo';
import { SiteImage } from './SiteImage';

const stages = [
  { id: 'requirements', label: 'Your needs', title: 'Start with what you need to power.', description: 'Tell us about your site, daily energy use, and backup priorities.', image: 'step-1-consultation', alt: 'Project requirements checklist', outcome: 'A clear project brief', details: ['Location and available roof or land area', 'Appliances, operating hours, and electricity use', 'Budget and backup expectations'] },
  { id: 'site-review', label: 'Site review', title: 'Understand the site before the system.', description: 'Review the space, shading, access, and existing electrical connections.', image: 'step-2-site-survey', alt: 'Rooftop solar site assessment', outcome: 'Site requirements to guide the design', details: ['Roof or land conditions and installation access', 'Shading for solar, or available wind information', 'Electrical connection and equipment placement'] },
  { id: 'design', label: 'Design & estimate', title: 'Review the plan and the equipment.', description: 'Compare system capacity, component specifications, and an itemized estimate.', image: 'step-3-system-design', alt: 'Solar system wiring and equipment plan', outcome: 'An agreed scope and equipment list', details: ['Generation, inverter, and storage requirements', 'Equipment choices and estimated costs', 'Installation scope, exclusions, and any approval requirements'] },
  { id: 'installation', label: 'Installation', title: 'Install, test, and hand over.', description: 'Agree the schedule, coordinate installation, and review the system at handover.', image: 'step-4-installation', alt: 'Solar panel installation and tools', outcome: 'A tested system and handover records', details: ['Schedule based on site readiness and equipment availability', 'Mounting, wiring, and equipment installation', 'Commissioning checks and operating guidance'] },
  { id: 'aftercare', label: 'Aftercare', title: 'Keep the project information together.', description: 'Use your project portal to follow updates, retain documents, and request support.', image: 'step-5-monitoring', alt: 'System performance monitoring', outcome: 'A clear point of contact for support', details: ['Project status and available installation documents', 'Equipment and warranty information recorded at handover', 'Support requests through your customer workspace'] },
];
const questions = [
  ['Do I need to know my system size first?', 'You can start with the appliances you use and their daily operating hours. The planning workspace helps you develop an initial estimate before you review equipment.'],
  ['What should I prepare for the first discussion?', 'Your project location, an electricity bill or appliance list, photos of the available space, and your backup priorities are useful starting points.'],
  ['When is the installation schedule confirmed?', 'The schedule is agreed after reviewing the site, equipment availability, and installation scope. Discuss any access or timing constraints before confirming the project.'],
];

export function HowWeWork() {
  return <L as="div" className="how-work-page">
    <L as="section" className="public-container process-intro cinematic-intro"><CinematicVideo /><L as="div" className="cinematic-intro-copy"><L as="span" className="public-eyebrow">How we work</L><L as="h1">From your first idea<L as="br" />to a working system.</L><L as="p">A clear process for planning, installation, and the support that follows.</L></L><Link className="public-button" href="/contact">Discuss your project <FiArrowRight aria-hidden="true" /></Link></L>
    <L as="nav" className="public-container process-stage-nav" aria-label="Installation stages">{stages.map((stage, i) => <L as="a" key={stage.id} href={`#${stage.id}`}><L as="span">0{i + 1}</L>{stage.label}<FiArrowRight aria-hidden="true" /></L>)}</L>
    <section className="public-container process-journey process-scroll-journey" aria-labelledby="process-heading">
      <L as="div" className="process-section-title"><L as="h2" id="process-heading">Five steps. One clear plan.</L><L as="p">Scroll to follow your project, step by step.</L></L>
      <ol className="process-zigzag-list">
        {stages.map((stage, i) => <li id={stage.id} key={stage.id} className="process-zigzag-step" aria-labelledby={`title-${stage.id}`}>
          <L as="span" className="process-timeline-number" aria-hidden="true">0{i + 1}</L>
          <div className="process-zigzag-art"><SiteImage src={`/images/${stage.image}.svg`} alt={stage.alt} width={600} height={360} loading={i === 0 ? 'eager' : 'lazy'} /></div>
          <L as="div" className="process-stage-copy"><L as="span" className="public-step-number">Step 0{i + 1} · {stage.label}</L><L as="h3" id={`title-${stage.id}`}>{stage.title}</L><L as="p">{stage.description}</L><L as="div" className="process-outcome"><FiCheck aria-hidden="true" /><L as="span">{stage.outcome}</L></L><L as="ul" className="process-scene-details">{stage.details.map(detail => <L as="li" key={detail}>{detail}</L>)}</L></L>
        </li>)}
      </ol>
    </section>
    <L as="section" className="process-preparation"><L as="div" className="public-container"><L as="div"><L as="span" className="public-eyebrow">Before we begin</L><L as="h2">A little preparation.<L as="br" />A clearer conversation.</L></L><L as="ul">{['Your project location', 'A recent bill or appliance list', 'Photos of your roof or site', 'Your budget and backup needs'].map(item => <L as="li" key={item}><FiCheck aria-hidden="true" />{item}</L>)}</L></L></L>
    <L as="section" className="public-container process-standards"><L as="div"><L as="span" className="public-eyebrow">Why work with us</L><L as="h2">Practical at every stage.</L></L><L as="div">{[{ Icon: FiShield, title: 'Requirements first', text: 'Review the site and your energy needs before choosing components.' }, { Icon: FiLayers, title: 'Visible equipment costs', text: 'Compare specifications and build an itemized component list.' }, { Icon: FiTool, title: 'A connected workspace', text: 'Keep project updates, documents, and support in one place.' }].map(({ Icon, title, text }) => <L as="article" key={title}><Icon aria-hidden="true" /><L as="div"><L as="h3">{title}</L><L as="p">{text}</L></L></L>)}</L></L>
    <L as="section" className="public-container process-faq"><L as="h2">A few things to know.</L><L as="div">{questions.map(([question, answer]) => <L as="details" key={question}><L as="summary">{question}<FiPlus aria-hidden="true" /></L><L as="p">{answer}</L></L>)}</L></L>
    <L as="section" className="public-container process-next-step"><L as="div"><L as="h2">Ready for your first step?</L><L as="p">Start with your requirements. We’ll help you put the pieces together.</L></L><Link className="public-button" href="/contact">Start a conversation <FiArrowRight aria-hidden="true" /></Link></L>
  </L>;
}
