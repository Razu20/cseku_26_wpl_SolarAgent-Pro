import type { Metadata } from 'next';
import { LandingPage } from '../../src/screens/LandingPage';

export const metadata: Metadata = {
  title: 'Solar ROI Calculator | SolarAgent Pro',
  description:
    'Estimate your solar system size, required roof space, installation cost in BDT, monthly and annual savings, and payback period for Bangladesh homes and businesses.',
  openGraph: {
    title: 'Solar ROI Calculator | SolarAgent Pro',
    description:
      'Calculate your recommended solar system size, installation cost, and ROI in seconds.',
    type: 'website',
  },
};

export default function SolarCalculatorRoute() {
  return <LandingPage />;
}
