import { createPool } from 'mysql2/promise';
import { config } from '../config';

function parseMysqlUrl(mysqlUrl: string) {
  const parsed = new URL(mysqlUrl);
  const dbName = parsed.pathname.replace(/^\//, '');

  if (!dbName) {
    throw new Error('MYSQL_DATABASE_URL must include a database name in the path, e.g. ...:3306/dip');
  }

  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    throw new Error('Database name may only contain letters, digits, and underscores.');
  }

  parsed.pathname = '/';
  parsed.search = '';
  parsed.hash = '';

  return {
    dbName,
    serverUrl: parsed.toString(),
  };
}

async function main() {
  if (!config.mysqlDatabaseUrl) {
    throw new Error('MYSQL_DATABASE_URL is not configured.');
  }

  const { dbName, serverUrl } = parseMysqlUrl(config.mysqlDatabaseUrl);

  // Connect without a DB selected so we can create the target DB if missing.
  const adminPool = createPool({
    uri: serverUrl,
    connectionLimit: 2,
    waitForConnections: true,
    queueLimit: 0,
  });

  const adminConn = await adminPool.getConnection();
  try {
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
  } finally {
    adminConn.release();
    await adminPool.end();
  }

  const pool = createPool({
    uri: config.mysqlDatabaseUrl,
    connectionLimit: 5,
    waitForConnections: true,
    queueLimit: 0,
  });

  const conn = await pool.getConnection();

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(191) PRIMARY KEY,
        username VARCHAR(191) NOT NULL UNIQUE,
        email VARCHAR(191) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        is_admin TINYINT(1) NOT NULL DEFAULT 0,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_stats (
        user_id VARCHAR(191) PRIMARY KEY,
        xp INT NOT NULL DEFAULT 0,
        level INT NOT NULL DEFAULT 1,
        streak_days INT NOT NULL DEFAULT 0,
        last_activity_date VARCHAR(20) NULL,
        lives INT NOT NULL DEFAULT 5,
        lives_last_recharged_at BIGINT NOT NULL,
        total_questions_answered INT NOT NULL DEFAULT 0,
        total_correct INT NOT NULL DEFAULT 0,
        CONSTRAINT fk_user_stats_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS topics (
        id INT PRIMARY KEY,
        name VARCHAR(191) NOT NULL,
        description TEXT NOT NULL,
        icon_key VARCHAR(50) NOT NULL,
        order_index INT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id INT PRIMARY KEY,
        topic_id INT NOT NULL,
        difficulty INT NOT NULL,
        type VARCHAR(20) NOT NULL,
        prompt TEXT NOT NULL,
        option_a TEXT NULL,
        option_b TEXT NULL,
        option_c TEXT NULL,
        option_d TEXT NULL,
        answer TEXT NOT NULL,
        image_url TEXT NULL,
        explanation TEXT NULL,
        CONSTRAINT fk_questions_topic FOREIGN KEY (topic_id) REFERENCES topics(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_module_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id VARCHAR(191) NOT NULL,
        topic_id INT NOT NULL,
        questions_seen INT NOT NULL DEFAULT 0,
        questions_correct INT NOT NULL DEFAULT 0,
        current_difficulty INT NOT NULL DEFAULT 1,
        xp_earned INT NOT NULL DEFAULT 0,
        completed TINYINT(1) NOT NULL DEFAULT 0,
        last_attempted_at BIGINT NULL,
        UNIQUE KEY ump_user_topic (user_id, topic_id),
        CONSTRAINT fk_ump_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_ump_topic FOREIGN KEY (topic_id) REFERENCES topics(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(191) PRIMARY KEY,
        user_id VARCHAR(191) NOT NULL,
        topic_id INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        started_at BIGINT NOT NULL,
        ended_at BIGINT NULL,
        initial_difficulty INT NOT NULL,
        final_difficulty INT NULL,
        xp_earned INT NOT NULL DEFAULT 0,
        lives_lost INT NOT NULL DEFAULT 0,
        questions_answered INT NOT NULL DEFAULT 0,
        correct_count INT NOT NULL DEFAULT 0,
        current_difficulty INT NOT NULL DEFAULT 1,
        consecutive_correct INT NOT NULL DEFAULT 0,
        consecutive_wrong INT NOT NULL DEFAULT 0,
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_sessions_topic FOREIGN KEY (topic_id) REFERENCES topics(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS session_answers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(191) NOT NULL,
        question_id INT NOT NULL,
        user_answer TEXT NOT NULL,
        is_correct TINYINT(1) NOT NULL,
        difficulty_at_time INT NOT NULL,
        time_taken_ms INT NULL,
        answered_at BIGINT NOT NULL,
        CONSTRAINT fk_sa_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
        CONSTRAINT fk_sa_question FOREIGN KEY (question_id) REFERENCES questions(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_question_progress (
        user_id VARCHAR(191) NOT NULL,
        question_id INT NOT NULL,
        answered_correctly TINYINT(1) NOT NULL DEFAULT 0,
        attempts INT NOT NULL DEFAULT 0,
        last_attempted_at BIGINT NOT NULL,
        PRIMARY KEY (user_id, question_id),
        CONSTRAINT fk_uqp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_uqp_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('MySQL schema initialization complete.');
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Failed to initialize MySQL schema:', err);
  process.exit(1);
});
