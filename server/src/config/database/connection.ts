import { Pool, PoolConfig, PoolClient } from 'pg';
import { config } from '../environment';

/**
 * Database Connection Configuration
 * 
 * This module handles PostgreSQL database connections using connection pooling
 * for optimal performance and resource management.
 */

// Database configuration interface
interface DatabaseConfig extends PoolConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean | object;
  max?: number;
  min?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
}

// Create database configuration
const dbConfig: DatabaseConfig = {
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  user: config.database.user,
  password: config.database.password,
  ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
  
  // Connection pool settings
  max: config.database.pool.max || 10,
  min: config.database.pool.min || 2,
  idleTimeoutMillis: config.database.pool.idleTimeout || 30000,
  connectionTimeoutMillis: 10000,
  
  // Additional pool settings
  allowExitOnIdle: true,
  keepAlive: true,
  keepAliveInitialDelayMillis: 0,
};

// Create connection pool
let pool: Pool | null = null;

/**
 * Get database connection pool
 * Creates a new pool if one doesn't exist
 */
export const getPool = (): Pool => {
  if (!pool) {
    pool = new Pool(dbConfig);
    
    // Handle pool errors
    pool.on('error', (err: Error) => {
      console.error('Unexpected error on idle client', err);
    });
    
    // Handle pool connect events
    pool.on('connect', () => {
      console.log('New client connected to database');
    });
    
    // Handle pool acquire events
    pool.on('acquire', () => {
      console.log('Client acquired from pool');
    });
    
    // Handle pool remove events
    pool.on('remove', () => {
      console.log('Client removed from pool');
    });
  }
  
  return pool;
};

/**
 * Get a client from the pool
 * Returns a promise that resolves to a PoolClient
 */
export const getClient = async (): Promise<PoolClient> => {
  const pool = getPool();
  return await pool.connect();
};

/**
 * Execute a query with automatic client management
 * @param query SQL query string
 * @param params Query parameters
 * @returns Query result
 */
export const query = async (query: string, params?: any[]): Promise<any> => {
  const client = await getClient();
  
  try {
    const result = await client.query(query, params);
    return result;
  } finally {
    client.release();
  }
};

/**
 * Execute a transaction
 * @param callback Function that receives a client and should return a promise
 * @returns Transaction result
 */
export const transaction = async <T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> => {
  const client = await getClient();
  
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Test database connection
 * @returns Promise<boolean> - true if connection successful
 */
export const testConnection = async (): Promise<boolean> => {
  try {
    const result = await query('SELECT NOW() as current_time');
    console.log('Database connection successful:', result.rows[0]);
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
};

/**
 * Close the database pool
 * Should be called when shutting down the application
 */
export const closePool = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('Database pool closed');
  }
};

/**
 * Get pool statistics
 * @returns Pool statistics object
 */
export const getPoolStats = () => {
  if (!pool) {
    return null;
  }
  
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
};

/**
 * Health check for database connection
 * @returns Health status object
 */
export const healthCheck = async () => {
  try {
    const start = Date.now();
    await query('SELECT 1');
    const duration = Date.now() - start;
    
    return {
      status: 'healthy',
      responseTime: `${duration}ms`,
      pool: getPoolStats(),
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      pool: getPoolStats(),
    };
  }
};

// Graceful shutdown handling
process.on('SIGINT', async () => {
  console.log('Received SIGINT, closing database pool...');
  await closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, closing database pool...');
  await closePool();
  process.exit(0);
});

export default {
  getPool,
  getClient,
  query,
  transaction,
  testConnection,
  closePool,
  getPoolStats,
  healthCheck,
};
