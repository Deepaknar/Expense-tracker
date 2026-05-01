import { randomUUID } from 'node:crypto';
import { usingMongo } from '../config/database.js';
import { User } from '../models/User.js';
import { memoryStore } from './demoStore.js';

function normalizeUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user._id?.toString?.() || user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    passwordHash: user.passwordHash,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function publicUser(user) {
  const normalized = normalizeUser(user);
  if (!normalized) {
    return null;
  }

  const { passwordHash, ...safeUser } = normalized;
  return safeUser;
}

export const userRepository = {
  async findByEmail(email) {
    const normalizedEmail = email.toLowerCase().trim();

    if (usingMongo()) {
      return normalizeUser(await User.findOne({ email: normalizedEmail }).select('+passwordHash').lean());
    }

    return normalizeUser(memoryStore.users.find((user) => user.email === normalizedEmail));
  },

  async findByUsername(username) {
    const normalizedUsername = username.toLowerCase().trim();

    if (usingMongo()) {
      return normalizeUser(await User.findOne({ username: normalizedUsername }).select('+passwordHash').lean());
    }

    return normalizeUser(memoryStore.users.find((user) => user.username === normalizedUsername));
  },

  async findByUsernameOrEmail(identifier) {
    const normalizedIdentifier = identifier.toLowerCase().trim();

    if (usingMongo()) {
      return normalizeUser(
        await User.findOne({
          $or: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }]
        })
          .select('+passwordHash')
          .lean()
      );
    }

    return normalizeUser(
      memoryStore.users.find((user) => user.username === normalizedIdentifier || user.email === normalizedIdentifier)
    );
  },

  async findById(id) {
    if (usingMongo()) {
      return normalizeUser(await User.findById(id).select('+passwordHash').lean());
    }

    return normalizeUser(memoryStore.users.find((user) => user.id === id));
  },

  async create(payload) {
    if (usingMongo()) {
      const user = await User.create({
        ...payload,
        username: payload.username.toLowerCase().trim(),
        email: payload.email.toLowerCase().trim()
      });
      return normalizeUser(user.toObject());
    }

    const user = {
      id: randomUUID(),
      ...payload,
      username: payload.username.toLowerCase().trim(),
      email: payload.email.toLowerCase().trim(),
      role: payload.role || 'user',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    memoryStore.users.push(user);
    return normalizeUser(user);
  },

  async list() {
    if (usingMongo()) {
      const users = await User.find().sort({ createdAt: -1 }).lean();
      return users.map(publicUser);
    }

    return memoryStore.users
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(publicUser);
  },

  async updateRole(id, role) {
    if (usingMongo()) {
      return publicUser(await User.findByIdAndUpdate(id, { role }, { new: true }).lean());
    }

    const user = memoryStore.users.find((item) => item.id === id);
    if (!user) {
      return null;
    }

    user.role = role;
    user.updatedAt = new Date();
    return publicUser(user);
  }
};

