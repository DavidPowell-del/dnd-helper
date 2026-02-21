import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USERS_FILE = path.join(__dirname, 'users.json');

function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function findUserByEmail(email) {
  const users = readUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

export function findUserById(id) {
  const users = readUsers();
  return users.find((u) => u.id === id) || null;
}

export function createUser(email, hashedPassword, displayName) {
  const users = readUsers();
  const user = {
    id: uuidv4(),
    email: email.toLowerCase(),
    password: hashedPassword,
    displayName,
    createdAt: Date.now(),
  };
  users.push(user);
  writeUsers(users);
  return user;
}
