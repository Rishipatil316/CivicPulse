const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Issue = require('../models/issue');

// Pune, India neighborhood anchors for realistic coordinates
const PUNE_AREAS = [
  { name: 'Kothrud, Near Karve Statue', lat: 18.5074, lng: 73.8077 },
  { name: 'Shivajinagar, FC Road', lat: 18.5284, lng: 73.8414 },
  { name: 'Baner, High Street', lat: 18.5590, lng: 73.7868 },
  { name: 'Aundh, Parihar Chowk', lat: 18.5612, lng: 73.8070 },
  { name: 'Koregaon Park, Lane 6', lat: 18.5362, lng: 73.8939 },
  { name: 'Viman Nagar, Datta Mandir Chowk', lat: 18.5679, lng: 73.9143 },
  { name: 'Hadapsar, Magarpatta Main Gate', lat: 18.5158, lng: 73.9272 },
  { name: 'Deccan Gymkhana, JM Road', lat: 18.5196, lng: 73.8428 },
  { name: 'Swargate, Jedhe Chowk', lat: 18.5018, lng: 73.8636 },
  { name: 'Wakad, Datta Mandir Road', lat: 18.5987, lng: 73.7685 },
  { name: 'Pimpri, Main Bazaar Road', lat: 18.6279, lng: 73.8009 },
  { name: 'Camp, MG Road', lat: 18.5166, lng: 73.8794 },
  { name: 'Kharadi, EON IT Park Road', lat: 18.5515, lng: 73.9498 },
  { name: 'Sinhagad Road, Anand Nagar', lat: 18.4819, lng: 73.8226 },
  { name: 'Bavdhan, NDA Pashan Road', lat: 18.5135, lng: 73.7793 },
];

const ISSUE_TEMPLATES = [
  {
    category: 'Pothole',
    department: 'Roads',
    titles: [
      'Deep pothole causing two-wheeler skids',
      'Cratered road stretch near bus stop',
      'Damaged speed breaker and broken asphalt',
      'Water-filled pothole blocking left lane',
      'Collapsed manhole cover edge on main road',
      'Severe road erosion after recent rain',
      'Broken footpath tiles near school crossing',
      'Unpaved trench left open after cable work',
      'Uneven road patch causing traffic bottleneck',
      'Sunken road surface near signal junction',
    ],
    descriptions: [
      'A large pothole has formed right in the middle of the commuter lane, posing a serious hazard to two-wheelers and cyclists during evening rush hour.',
      'Heavy monsoon runoff has washed away the top tar layer, leaving sharp gravel and deep craters along a 30-meter stretch.',
      'Vehicles are forced to swerve into oncoming traffic to avoid this damaged patch. Urgent resurfacing is needed before an accident occurs.',
    ],
  },
  {
    category: 'Garbage',
    department: 'Sanitation',
    titles: [
      'Overflowing community garbage bin',
      'Illegal construction debris dumped on roadside',
      'Uncollected household waste pile for 4 days',
      'Plastic and organic waste clogging corner plot',
      'Foul odor from uncleaned market waste point',
      'Stray animals scattering open garbage bags',
      'Blocked roadside drain full of plastic litter',
      'Overflowing dry-waste container near park',
      'Dead foliage and garden waste pileup',
      'Uncovered waste bin attracting mosquitoes',
    ],
    descriptions: [
      'The municipal bin at this junction has been overflowing for several days, spilling onto the pedestrian walkway and creating an unhygienic environment.',
      'Unidentified vehicles dumped construction rubble and mixed waste overnight, blocking half the service lane.',
      'Residents are facing foul smell and mosquito breeding due to irregular garbage collection in this sector.',
    ],
  },
  {
    category: 'Streetlight',
    department: 'Electricity',
    titles: [
      'Three consecutive streetlights not working',
      'Flickering LED pole near pedestrian crossing',
      'Dark alley stretch after transformer trip',
      'Exposed junction box on streetlight pole',
      'Tilted streetlight pole after heavy winds',
      'Timer fault keeping streetlamps off all night',
      'Broken lamp housing at residential entrance',
      'Dim and failing sodium lamp near bus shelter',
      'Sparking overhead wire near pole #14',
      'Pitch-dark service road behind market',
    ],
    descriptions: [
      'The streetlights along this 150-meter stretch have been completely dark for the past week, making it unsafe for pedestrians and late-evening commuters.',
      'The pole junction box cover is missing with live wires exposed at child height. Needs immediate electrical team inspection.',
      'Multiple LED fixtures are flickering intermittently and shut off around 9 PM.',
    ],
  },
  {
    category: 'Water',
    department: 'Water Supply',
    titles: [
      'Major drinking water pipeline leakage',
      'Contaminated muddy water in morning supply',
      'Broken valve wasting thousands of liters',
      'Low water pressure across entire lane',
      'Overflowing overhead tank flooding street',
      'Leaking underground main causing road sinkage',
      'Irregular water supply timing for 5 days',
      'Damaged public water tap near bus stand',
      'Waterlogging from burst supply joint',
      'Rust-colored water coming through taps',
    ],
    descriptions: [
      'Clean drinking water has been gushing out of a cracked underground joint since early morning, flooding the roadside and reducing household pressure.',
      'Residents are receiving turbid, foul-smelling water for the last two supply cycles. Urgent pipeline flushing and testing required.',
      'A damaged main valve has been leaking continuously for 48 hours, wasting water and making the intersection slippery.',
    ],
  },
  {
    category: 'Other',
    department: 'Not Assigned',
    titles: [
      'Clogged stormwater drain overflowing onto road',
      'Fallen tree branch blocking footpath',
      'Missing safety railing on pedestrian bridge',
      'Broken park bench and damaged swing',
      'Open storm drain without iron grating',
      'Faded zebra crossing outside primary school',
      'Blocked culvert causing knee-deep waterlogging',
      'Damaged traffic mirror at blind turn',
      'Overgrown bushes hiding road sign',
      'Loose manhole lid making loud noise',
    ],
    descriptions: [
      'The stormwater grate is completely choked with silt and leaves, causing rainwater to back up onto the road and into nearby shops.',
      'An open drain without a protective cover right next to the footpath is dangerous for children and elderly pedestrians.',
      'A large branch snapped during last night’s wind and is resting on the sidewalk, forcing pedestrians onto the main carriageway.',
    ],
  },
];

const STATUSES = ['Pending', 'In Progress', 'Resolved'];

function jitter(coord, maxDelta = 0.0045) {
  return Number((coord + (Math.random() - 0.5) * 2 * maxDelta).toFixed(6));
}

function randomPastDate(daysBack = 30) {
  const now = Date.now();
  const offset = Math.floor(Math.random() * daysBack * 24 * 60 * 60 * 1000);
  return new Date(now - offset);
}

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('Error: MONGO_URI is not configured in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const hashedPassword = await bcrypt.hash('Demo@123', 10);

  // Upsert demo accounts + additional realistic citizens
  const userSpecs = [
    { name: 'Ward Officer Rajesh', email: 'admin@civicpulse.in', role: 'admin' },
    { name: 'Aarav Kulkarni', email: 'citizen@civicpulse.in', role: 'citizen' },
    { name: 'Priya Deshmukh', email: 'priya.d@example.com', role: 'citizen' },
    { name: 'Rohan Joshi', email: 'rohan.j@example.com', role: 'citizen' },
    { name: 'Sneha Patil', email: 'sneha.p@example.com', role: 'citizen' },
    { name: 'Vikram Nair', email: 'vikram.n@example.com', role: 'citizen' },
  ];

  const users = [];
  for (const spec of userSpecs) {
    const user = await User.findOneAndUpdate(
      { email: spec.email },
      {
        $set: {
          name: spec.name,
          email: spec.email,
          password: hashedPassword,
          role: spec.role,
          isVerified: true,
        },
        $unset: { otp: '', otpExpires: '' },
      },
      { upsert: true, new: true }
    );
    users.push(user);
  }

  const citizens = users.filter((u) => u.role === 'citizen');
  const isFresh = process.argv.includes('--fresh');

  if (isFresh) {
    await Issue.deleteMany({});
    console.log('Cleared existing issues (--fresh).');
  }

  const existingCount = await Issue.countDocuments();
  if (existingCount >= 40 && !isFresh) {
    console.log(`Database already has ${existingCount} issues. Run with --fresh to reset and re-seed.`);
    await mongoose.disconnect();
    return;
  }

  const issuesToInsert = [];
  const totalIssues = 50;

  for (let i = 0; i < totalIssues; i++) {
    const template = ISSUE_TEMPLATES[i % ISSUE_TEMPLATES.length];
    const titleIdx = Math.floor(i / ISSUE_TEMPLATES.length) % template.titles.length;
    const descIdx = i % template.descriptions.length;
    const area = PUNE_AREAS[i % PUNE_AREAS.length];
    const creator = citizens[i % citizens.length];

    // Weighted realistic statuses: ~35% Pending, ~30% In Progress, ~35% Resolved
    const statusRoll = i % 10;
    const status =
      statusRoll < 3 ? STATUSES[0] : statusRoll < 6 ? STATUSES[1] : STATUSES[2];

    const department =
      status === 'Pending' && i % 2 === 0 ? 'Not Assigned' : template.department;

    // Random subset of citizen supporters
    const supporterCount = Math.floor(Math.random() * citizens.length);
    const supporters = citizens.slice(0, supporterCount).map((c) => c._id);

    const createdAt = randomPastDate(28);
    const updatedAt =
      status === 'Resolved'
        ? new Date(createdAt.getTime() + Math.floor(Math.random() * 4 * 24 * 60 * 60 * 1000))
        : createdAt;

    issuesToInsert.push({
      title: template.titles[titleIdx],
      description: template.descriptions[descIdx],
      category: template.category,
      location: {
        address: `${area.name}, Pune`,
        latitude: jitter(area.lat),
        longitude: jitter(area.lng),
      },
      status,
      department,
      createdBy: creator._id,
      supporters,
      createdAt,
      updatedAt,
    });
  }

  await Issue.insertMany(issuesToInsert);
  console.log(`Seeded ${issuesToInsert.length} realistic civic issues around Pune!`);
  console.log('Demo Admin:   admin@civicpulse.in   / Demo@123');
  console.log('Demo Citizen: citizen@civicpulse.in / Demo@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
