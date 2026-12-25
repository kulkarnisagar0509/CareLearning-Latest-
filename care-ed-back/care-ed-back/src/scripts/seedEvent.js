// Creates the "Your Next Step in Canada" event as a DRAFT with the client's
// content. Safe to re-run: does nothing if the slug already exists.
//
//   node src/scripts/seedEvent.js
//
// PLACEHOLDERS to replace in the admin panel (Events) before publishing:
//   - date/time (client's Nov 13, 2026 date has passed; set to Dec 11 for now)
//   - Microsoft Teams joining link
//   - poster and Bridgewayz logo
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../models/Event.js';

dotenv.config();

const SLUG = 'your-next-step-in-canada';

const event = {
  title: 'Your Next Step in Canada: Healthcare, Construction & French',
  slug: SLUG,
  summary: 'A free online information session on healthcare and construction training, French language preparation, career counselling and potential permanent residence pathways.',
  description: [
    'Join Care-Ed Learning Centre and Bridgewayz for a **free online information session** exploring healthcare and construction training, French language preparation, career counselling, and potential permanent residence pathways.'
  ].join('\n\n'),
  audience: 'Ideal for people in Canada on work permits who are exploring training, career changes, or opportunities in New Brunswick.',
  topicsHeading: 'Topics',
  topics: [
    'Healthcare and construction training options',
    'French language learning and test preparation',
    'Career counselling and employment preparation',
    'New Brunswick opportunities and relocation considerations',
    'Potential permanent residence pathways',
    'Admissions, tuition, payment options, and practical training'
  ],
  highlight: '21 of our graduates have received job offers in New Brunswick since April 2026.',
  // PLACEHOLDER: Friday, December 11, 2026, 1:00–2:30 p.m. Pacific
  startAt: new Date('2026-12-11T21:00:00Z'),
  endAt: new Date('2026-12-11T22:30:00Z'),
  primaryTimeZone: 'America/Vancouver',
  displayTimeZones: ['America/Vancouver', 'America/Edmonton', 'America/Toronto', 'America/Moncton'],
  locationLabel: 'Online — Microsoft Teams',
  meetingLink: '',
  partners: [
    { name: 'Care-Ed Learning Centre', logo: {} },
    { name: 'Bridgewayz', logo: {} }
  ],
  contactEmail: 'info@carelearning.ca',
  contactPhone: '506-634-8906',
  footerNote: 'Care-Ed Learning Centre is registered under the New Brunswick Private Occupational Training Act.',
  disclaimer: 'Employment and permanent residence are not guaranteed. Study eligibility and immigration options depend on individual circumstances. Award terms apply.',
  status: 'draft',
  featuredOnHome: true,
  registrationOpen: true,
  registerButtonText: 'Register for Free',
  closedButtonText: 'Enquire About Our Programs',
  closedButtonLink: '/contact',
  reminderHours: [24, 1]
};

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await Event.findOne({ slug: SLUG });
  if (existing) {
    console.log(`Event "${SLUG}" already exists (${existing.status}). Nothing changed.`);
  } else {
    await Event.create(event);
    console.log(`Created draft event "${SLUG}". Publish it from Admin → Events.`);
  }
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
