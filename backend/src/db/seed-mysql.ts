import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { createPool } from 'mysql2/promise';
import { config } from '../config';

const TOPICS = [
  {
    id: 1,
    name: 'Basic Laws',
    description: "Ohm's Law, KCL, KVL, Thevenin & Norton Theorems",
    iconKey: '⚡',
    orderIndex: 1,
  },
  {
    id: 2,
    name: 'Capacitors & Inductors',
    description: 'Energy storage elements, time constants',
    iconKey: '🔋',
    orderIndex: 2,
  },
  {
    id: 3,
    name: 'First & Second Order Circuits',
    description: 'Transient response, RC, RL, RLC circuits',
    iconKey: '📈',
    orderIndex: 3,
  },
  {
    id: 4,
    name: 'Operational Amplifiers',
    description: 'Op-amp configurations, ideal op-amp analysis',
    iconKey: '🔌',
    orderIndex: 4,
  },
  {
    id: 5,
    name: 'Laplace Transform',
    description: 's-domain analysis, transfer functions',
    iconKey: '🔄',
    orderIndex: 5,
  },
  {
    id: 6,
    name: 'Transfer Functions & Two-Port Networks',
    description: 'Network functions, poles & zeros, two-port parameters',
    iconKey: '🕸️',
    orderIndex: 6,
  },
  {
    id: 7,
    name: 'AC Circuit Analysis',
    description: 'Phasors, impedance, power, frequency response',
    iconKey: '〰️',
    orderIndex: 7,
  },
];

interface CsvRow {
  id: string;
  topic_id: string;
  difficulty: string;
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  answer: string;
  image_url: string;
  explanation: string;
  created_at: string;
  type: string;
}

function normalizeNullable(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === 'NULL' || trimmed === '[object Object]') return null;
  return trimmed;
}

async function main() {
  if (!config.mysqlDatabaseUrl) {
    throw new Error('MYSQL_DATABASE_URL is not configured.');
  }

  const pool = createPool({
    uri: config.mysqlDatabaseUrl,
    connectionLimit: 5,
    waitForConnections: true,
    queueLimit: 0,
  });

  try {
    console.log('Seeding MySQL database...');

    // Seed topics
    for (const t of TOPICS) {
      await pool.query(
        `
          INSERT INTO topics (id, name, description, icon_key, order_index)
          VALUES (?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            description = VALUES(description),
            icon_key = VALUES(icon_key),
            order_index = VALUES(order_index)
        `,
        [t.id, t.name, t.description, t.iconKey, t.orderIndex]
      );
    }
    console.log(`Seeded ${TOPICS.length} topics.`);

    // Seed questions from CSV
    const csvPath = path.resolve(__dirname, '../../../questions.csv');
    if (!fs.existsSync(csvPath)) {
      throw new Error(`questions.csv not found at ${csvPath}`);
    }

    const raw = fs.readFileSync(csvPath, 'utf8');
    const rows: CsvRow[] = parse(raw, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true,
    });

    let inserted = 0;
    let skipped = 0;

    for (const row of rows) {
      const id = parseInt(row.id, 10);
      const topicId = parseInt(row.topic_id, 10);
      const difficulty = parseInt(row.difficulty, 10);

      if (isNaN(id) || isNaN(topicId) || isNaN(difficulty)) {
        skipped++;
        continue;
      }

      if (topicId < 1 || topicId > 7) {
        skipped++;
        continue;
      }

      const prompt = (row.prompt ?? '').trim();
      const answer = (row.answer ?? '').trim();
      if (!prompt || !answer) {
        skipped++;
        continue;
      }

      const type = (row.type ?? 'mcq').trim() || 'mcq';

      const optionA = normalizeNullable(row.option_a);
      const optionB = normalizeNullable(row.option_b);
      const optionC = normalizeNullable(row.option_c);
      const optionD = normalizeNullable(row.option_d);
      const imageUrl = normalizeNullable(row.image_url);
      const explanation = normalizeNullable(row.explanation);

      await pool.query(
        `
          INSERT INTO questions (
            id, topic_id, difficulty, type, prompt,
            option_a, option_b, option_c, option_d,
            answer, image_url, explanation
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            topic_id = VALUES(topic_id),
            difficulty = VALUES(difficulty),
            type = VALUES(type),
            prompt = VALUES(prompt),
            option_a = VALUES(option_a),
            option_b = VALUES(option_b),
            option_c = VALUES(option_c),
            option_d = VALUES(option_d),
            answer = VALUES(answer),
            image_url = VALUES(image_url),
            explanation = VALUES(explanation)
        `,
        [
          id,
          topicId,
          difficulty,
          type,
          prompt,
          optionA,
          optionB,
          optionC,
          optionD,
          answer,
          imageUrl,
          explanation,
        ]
      );

      inserted++;
    }

    console.log(`Seeded ${inserted} questions (${skipped} skipped).`);

    // Seed admin user (optional)
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminUsername = process.env.ADMIN_USERNAME ?? 'admin';

    if (adminEmail && adminPassword) {
      const [rowsByEmail] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [adminEmail]);
      const existing = (rowsByEmail as Array<{ id: string }>)[0] ?? null;

      if (!existing) {
        const id = uuidv4();
        const now = Date.now();
        const hash = bcrypt.hashSync(adminPassword, 12);

        await pool.query(
          `
            INSERT INTO users (id, username, email, password_hash, is_admin, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
          `,
          [id, adminUsername, adminEmail, hash, now]
        );

        await pool.query(
          `
            INSERT INTO user_stats (
              user_id,
              lives_last_recharged_at
            )
            VALUES (?, ?)
          `,
          [id, now]
        );

        console.log(`Created admin user: ${adminUsername} (${adminEmail})`);
      } else {
        await pool.query('UPDATE users SET is_admin = 1 WHERE email = ?', [adminEmail]);
        console.log(`Admin user already exists, ensured admin flag is set: ${adminEmail}`);
      }
    } else {
      console.log('No ADMIN_EMAIL/ADMIN_PASSWORD set - skipping admin seed.');
    }

    console.log('MySQL seeding complete.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Failed to seed MySQL database:', err);
  process.exit(1);
});
