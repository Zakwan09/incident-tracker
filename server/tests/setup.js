/**
 * Shared test setup. Every test file requires this first.
 *
 * Starts a throwaway MongoDB (mongodb-memory-server) on a random port with a temporary data
 * folder, connects Mongoose to it, and refuses to run if the connection points anywhere else,
 * so tests can never touch a real database.
 *
 * Tests run with Node's built-in runner (node:test) and Jest's `expect` assertions.
 * They were first planned and drafted with Code0's Test Writer, then corrected after review:
 * see README, "AI development experience".
 */
const { before, after, afterEach } = require('node:test');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

// Set before anything from src/ is required: config/env.js reads these when it loads,
// and dotenv never overrides a variable that is already set.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.MONGODB_URI = 'mongodb://memory-server-not-started-yet';

const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');

const REAL_MONGO_PORT = 27017;
let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;

  await mongoose.connect(uri);

  // Safety guard: the cleanup below deletes every document, so stop if this is not the memory server.
  const { host, port } = mongoose.connection;
  if (port === REAL_MONGO_PORT || `mongodb://${host}:${port}/` !== uri) {
    throw new Error(`Refusing to run tests: connected to ${host}:${port}, not the memory server (${uri})`);
  }

  // Build unique and text indexes before any test relies on them (duplicate checks, search).
  await Promise.all([User.init(), Service.init(), Incident.init()]);
});

afterEach(async () => {
  // deleteMany keeps the indexes; dropDatabase would remove them.
  await Promise.all([User.deleteMany({}), Service.deleteMany({}), Incident.deleteMany({})]);
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});
