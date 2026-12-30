import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, sqlite } from '../db/client.js';
import { runMigrations } from '../db/migrator.js';
import { users } from '../db/schema.js';
import { hashPassword } from '../shared/password.js';

const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.INITIAL_ADMIN_PASSWORD;
const name = process.env.INITIAL_ADMIN_NAME?.trim() || 'Gestor';

if (!email || !password) {
  console.error('Defina INITIAL_ADMIN_EMAIL e INITIAL_ADMIN_PASSWORD no ambiente.');
  process.exit(1);
}
if (password.length < 8) {
  console.error('A senha inicial precisa ter ao menos 8 caracteres.');
  process.exit(1);
}

// Garante que o schema está atualizado antes de inserir o gestor.
runMigrations(sqlite);

const existing = db.select().from(users).where(eq(users.email, email)).get();
if (existing) {
  console.log('Gestor já existe:', email);
  process.exit(0);
}

db.insert(users)
  .values({
    id: randomUUID(),
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'gestor',
    mustChangePassword: true,
  })
  .run();

console.log('Gestor criado:', email);