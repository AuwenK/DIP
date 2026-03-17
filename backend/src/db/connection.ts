import { createPool, type Pool } from 'mysql2/promise';
import { config } from '../config';

let mysqlPool: Pool | null = null;

export function getMySqlPool(): Pool {
	if (!config.mysqlDatabaseUrl) {
		throw new Error('MYSQL_DATABASE_URL is not configured');
	}

	if (!mysqlPool) {
		mysqlPool = createPool({
			uri: config.mysqlDatabaseUrl,
			connectionLimit: 10,
			waitForConnections: true,
			queueLimit: 0,
		});
	}

	return mysqlPool;
}
