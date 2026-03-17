import { getMySqlPool } from '../db/connection';

async function main() {
  const email = process.argv[2];

  if (!email) {
    console.error('Usage: tsx backend/src/scripts/make-admin.ts <email>');
    process.exit(1);
  }

  const pool = getMySqlPool();

  const [rows] = await pool.query(
    'SELECT id, username, is_admin AS isAdmin FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  const user = (rows as Array<{ id: string; username: string; isAdmin: number }>)[0] ?? null;

  if (!user) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }

  if (Number(user.isAdmin) === 1) {
    console.log(`${user.username} (${email}) is already an admin.`);
    return;
  }

  await pool.query('UPDATE users SET is_admin = 1 WHERE id = ?', [user.id]);
  console.log(`Promoted ${user.username} (${email}) to admin.`);
}

main().catch((err) => {
  console.error('Failed to promote user:', err);
  process.exit(1);
});
