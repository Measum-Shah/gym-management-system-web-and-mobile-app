import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'smartgym_dev_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    phone: user.phone,
    specialty: user.specialty,
    assignedTrainerId: user.assignedTrainerId,
    memberCode: user.memberCode,
    createdAt: user.createdAt,
  };
}

export async function register(req, res) {
  const { name, email, password, phone = '', role = 'member', specialty = '' } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email is already registered' });
  }

  // Self-registration only allows member or trainer? Keep public registration strictly member for security.
  const safeRole = role === 'member' ? 'member' : 'member';
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: safeRole,
    phone,
    specialty,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+passwordHash')
    .populate('assignedTrainerId', 'name email specialty phone');
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (user.status === 'inactive') {
    return res.status(403).json({ message: 'Account is deactivated. Contact gym admin.' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
}

export async function logout(_req, res) {
  res.json({ message: 'Logged out successfully' });
}

export async function getMe(req, res) {
  const user = await User.findById(req.user._id).populate('assignedTrainerId', 'name email specialty phone');
  res.json({ user });
}
