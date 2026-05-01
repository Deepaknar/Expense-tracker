import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { userRepository } from '../repositories/userRepository.js';

export const authRouter = express.Router();

const registerSchema = z.object({
  name: z.string().min(2),
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.'),
  email: z.string().email(),
  password: z.string().min(6)
});

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1)
});

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role
    },
    process.env.JWT_SECRET || 'dev-expense-tracker-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function toPublicUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const payload = registerSchema.parse(req.body);
    const existingEmail = await userRepository.findByEmail(payload.email);
    const existingUsername = await userRepository.findByUsername(payload.username);

    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    if (existingUsername) {
      return res.status(409).json({ message: 'This username is already taken.' });
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const user = await userRepository.create({
      name: payload.name,
      username: payload.username,
      email: payload.email,
      passwordHash,
      role: 'user'
    });

    res.status(201).json({
      user: toPublicUser(user),
      token: signToken(user)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const payload = loginSchema.parse(req.body);
    const user = await userRepository.findByUsernameOrEmail(payload.identifier);

    if (!user || !(await bcrypt.compare(payload.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    res.json({
      user: toPublicUser(user),
      token: signToken(user)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

