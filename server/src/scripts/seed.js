/**
 * Adds demo users, services and ~30 incidents spread over the last three weeks,
 * so the dashboard has something to show. It only adds data: nothing is deleted.
 *
 *   npm run seed
 *
 * Demo logins (password: password123): zakwan@demo.local, arjun@demo.local, sara@demo.local
 */
const mongoose = require('mongoose');
const { mongoUri } = require('../config/env');
const User = require('../models/User');
const Service = require('../models/Service');
const Incident = require('../models/Incident');

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

const DEMO_USERS = [
  { name: 'Zakwan Khan', email: 'zakwan@demo.local' },
  { name: 'Arjun Mehta', email: 'arjun@demo.local' },
  { name: 'Sara Khan', email: 'sara@demo.local' },
];

const DEMO_SERVICES = [
  { name: 'Payments API', description: 'Card and UPI payment processing', environment: 'production' },
  { name: 'Auth Service', description: 'Login, sessions and tokens', environment: 'production' },
  { name: 'Web Frontend', description: 'Customer-facing React app', environment: 'production' },
  { name: 'Notification Worker', description: 'Email and SMS queue consumer', environment: 'production' },
  { name: 'Reporting DB', description: 'Analytics replica', environment: 'staging' },
];

const TITLES = [
  'Checkout returns 500 errors',
  'Login latency above 3s',
  'SMS delivery delayed',
  'Dashboard charts not loading',
  'Replica lag over 10 minutes',
  'Memory leak in worker pods',
  'SSL certificate expiring soon',
  'Spike in 401 responses',
  'Disk usage at 92%',
  'Webhook retries piling up',
];

// A small deterministic random generator, so every run produces the same demo data.
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function findOrCreateUser({ name, email }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  return User.create({ name, email, password: 'password123', role: 'engineer' });
}

async function findOrCreateService(data) {
  return (await Service.findOne({ name: data.name })) || Service.create(data);
}

async function seed() {
  await mongoose.connect(mongoUri);
  console.log(`Connected to ${mongoose.connection.name}`);

  const users = await Promise.all(DEMO_USERS.map(findOrCreateUser));
  const alreadySeeded = await Incident.exists({ reportedBy: { $in: users.map((u) => u._id) } });
  if (alreadySeeded) {
    console.log('Demo incidents already exist; nothing added.');
    return;
  }

  const services = await Promise.all(DEMO_SERVICES.map(findOrCreateService));
  const rand = makeRandom(42);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const severities = ['P1', 'P2', 'P2', 'P3', 'P3', 'P3', 'P4', 'P4'];
  const now = Date.now();

  for (let i = 0; i < 30; i += 1) {
    const createdAt = new Date(now - rand() * 20 * DAY);
    const reporter = pick(users);
    const assignee = rand() < 0.8 ? pick(users) : null;
    const severity = pick(severities);
    const age = now - createdAt.getTime();
    // Older incidents are more likely to be resolved; P1s get fixed fastest.
    const resolved = age > 2 * DAY ? rand() < 0.85 : rand() < 0.3;
    const investigating = !resolved && rand() < 0.5;
    const hoursToFix = { P1: 1, P2: 4, P3: 12, P4: 30 }[severity] * (0.5 + rand());
    const resolvedAt = resolved ? new Date(Math.min(now, createdAt.getTime() + hoursToFix * HOUR)) : null;

    const at = (offsetMs) => new Date(createdAt.getTime() + offsetMs);
    const timeline = [
      { type: 'created', message: `Incident reported with severity ${severity}`, author: reporter._id, createdAt },
    ];
    if (assignee) timeline.push({ type: 'assignment', message: `Assigned to ${assignee.name}`, author: reporter._id, createdAt: at(10 * 60 * 1000) });
    if (investigating || resolved) {
      timeline.push({ type: 'status_change', message: 'Status changed from open to investigating', author: (assignee || reporter)._id, createdAt: at(20 * 60 * 1000) });
    }
    if (resolved) {
      timeline.push({ type: 'status_change', message: 'Status changed from investigating to resolved: fix deployed', author: (assignee || reporter)._id, createdAt: resolvedAt });
    }

    const incident = new Incident({
      title: pick(TITLES),
      description: 'Demo incident created by the seed script.',
      severity,
      status: resolved ? 'resolved' : investigating ? 'investigating' : 'open',
      service: pick(services)._id,
      reportedBy: reporter._id,
      assignee: assignee?._id ?? null,
      resolvedAt,
      timeline,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    });
    // timestamps: false keeps the back-dated createdAt values instead of "now".
    await incident.save({ timestamps: false });
  }

  console.log(`Added ${DEMO_USERS.length} demo users, ${services.length} services and 30 incidents.`);
  console.log('Demo logins use the password "password123".');
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
