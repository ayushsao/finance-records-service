const { User } = require('./models/User');
const { hashPassword } = require('./utils/auth');

// seeds default users on first run
async function seedDefaultUsers() {
  const count = await User.countDocuments();
  if (count > 0) return; // already seeded

  const users = [
    { username: 'admin', password: 'Admin@123', role: 'admin' },
    { username: 'analyst', password: 'Analyst@123', role: 'analyst' },
    { username: 'viewer', password: 'Viewer@123', role: 'viewer' }
  ];

  for (const u of users) {
    const hash = await hashPassword(u.password);
    await User.create({
      username: u.username,
      passwordHash: hash,
      role: u.role,
      isActive: true
    });
  }
}

module.exports = seedDefaultUsers;
