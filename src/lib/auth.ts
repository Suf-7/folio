import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { query, queryOne } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { readSessionToken, SESSION_COOKIE } from "./session";
import type { User } from "./types";
import { normalizeEmail, normalizeName, normalizePassword } from "./validation";

type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
};

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  return queryOne<UserRow>("SELECT id, email, name, password_hash FROM users WHERE email = ?", [
    email,
  ]);
}

export async function findUserById(id: string): Promise<User | null> {
  return queryOne<User>("SELECT id, email, name FROM users WHERE id = ?", [id]);
}

export async function authenticate(emailInput: unknown, passwordInput: unknown): Promise<User> {
  const email = normalizeEmail(emailInput);
  if (typeof passwordInput !== "string" || !passwordInput) {
    throw new Error("Enter your password.");
  }
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(passwordInput, user.password_hash)) {
    throw new Error("Email or password is incorrect.");
  }
  return { id: user.id, email: user.email, name: user.name };
}

export async function registerUser(
  nameInput: unknown,
  emailInput: unknown,
  passwordInput: unknown,
): Promise<User> {
  const name = normalizeName(nameInput);
  const email = normalizeEmail(emailInput);
  const password = normalizePassword(passwordInput);
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error("An account with that email already exists.");
  }

  const user: User = {
    id: randomUUID(),
    email,
    name,
  };
  await query("INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)", [
    user.id,
    user.email,
    user.name,
    hashPassword(password),
  ]);
  return user;
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const userId = readSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return findUserById(userId);
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    const error = new Error("Sign in required.");
    (error as Error & { status: number }).status = 401;
    throw error;
  }
  return user;
}

export async function listUsersExcept(userId: string): Promise<User[]> {
  return query<User>("SELECT id, email, name FROM users WHERE id != ? ORDER BY name", [userId]);
}
