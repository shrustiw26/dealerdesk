/* Seeds demo users and leads: npm run seed */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config';
import { User } from './models/User';
import { Lead } from './models/Lead';
import { TestRide } from './models/TestRide';
import { Notification } from './models/Notification';

const day = 24 * 60 * 60 * 1000;

async function seed() {
  await mongoose.connect(config.mongoUri);
  await Promise.all([User.deleteMany({}), Lead.deleteMany({}), TestRide.deleteMany({}), Notification.deleteMany({})]);

  const passwordHash = await bcrypt.hash('demo123', 10);
  const [manager, rahul, sneha] = await User.create([
    { name: 'Priya (Manager)', email: 'manager@dealerdesk.dev', passwordHash, role: 'manager' },
    { name: 'Rahul', email: 'rahul@dealerdesk.dev', passwordHash, role: 'salesperson' },
    { name: 'Sneha', email: 'sneha@dealerdesk.dev', passwordHash, role: 'salesperson' },
  ]);

  const now = Date.now();
  const leads = await Lead.create([
    { customerName: 'Amit Patil', phone: '9800000001', model: 'Pulsar N160', source: 'walk_in', stage: 'new', assignedTo: rahul._id, budget: 135000, nextFollowUp: new Date(now - day) },
    { customerName: 'Neha Joshi', phone: '9800000002', model: 'Chetak EV', source: 'website', stage: 'contacted', assignedTo: sneha._id, budget: 120000, nextFollowUp: new Date(now + day), activities: [{ note: 'Asked about EMI options', by: sneha._id, at: new Date(now - 2 * day) }] },
    { customerName: 'Rohan Deshmukh', phone: '9800000003', model: 'Dominar 400', source: 'referral', stage: 'test_ride', assignedTo: rahul._id, budget: 230000, nextFollowUp: new Date(now + 2 * day) },
    { customerName: 'Kavya Kulkarni', phone: '9800000004', model: 'Platina 110', source: 'phone', stage: 'negotiation', assignedTo: sneha._id, budget: 75000, nextFollowUp: new Date(now - 3 * day) },
    { customerName: 'Sagar More', phone: '9800000005', model: 'Pulsar NS200', source: 'walk_in', stage: 'won', assignedTo: rahul._id, budget: 160000 },
    { customerName: 'Pooja Shinde', phone: '9800000006', model: 'Chetak EV', source: 'website', stage: 'lost', assignedTo: sneha._id },
  ]);

  await TestRide.create({ lead: leads[2]._id, model: 'Dominar 400', scheduledAt: new Date(now + 3 * 60 * 60 * 1000), createdBy: rahul._id });

  console.log('Seeded. Login with manager@dealerdesk.dev / rahul@dealerdesk.dev / sneha@dealerdesk.dev, password demo123');
  console.log(`Manager id: ${manager.id}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
