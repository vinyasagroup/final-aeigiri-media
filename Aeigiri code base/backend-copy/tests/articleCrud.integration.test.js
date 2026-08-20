import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.resolve(backendDir, '.env') });

const requiredEnv = ['DATABASE_URL'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var for integration test: ${key}`);
  }
}

const TEST_PORT = process.env.INTEGRATION_TEST_PORT || '5057';
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

let serverProcess;
let dbClient;
let testAdminUsername;
let testAdminPassword;

const { Client } = pg;

const hashPassword = (password, salt) =>
  crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');

const waitForServerReady = async () => {
  for (let attempt = 1; attempt <= 40; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/healthz`);
      if (response.ok) {
        return;
      }
    } catch {
      // Retry until server boot completes.
    }
    await delay(250);
  }

  throw new Error('Integration test server did not become ready in time');
};

const spawnServer = () => {
  serverProcess = spawn(process.execPath, ['server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      PORT: TEST_PORT,
      NODE_ENV: 'test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProcess.stdout.on('data', () => {
    // Keep process stream attached for debugging if needed.
  });

  serverProcess.stderr.on('data', () => {
    // Keep process stream attached for debugging if needed.
  });
};

const stopServer = async () => {
  if (!serverProcess) return;
  serverProcess.kill('SIGINT');
  try {
    await once(serverProcess, 'exit');
  } catch {
    // Ignore shutdown race.
  }
  serverProcess = undefined;
};

const loginAsAdmin = async () => {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: testAdminUsername,
      password: testAdminPassword,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  assert.equal(response.status, 200, `Login failed: ${JSON.stringify(payload)}`);
  assert.ok(payload.token, 'Expected JWT token in login response');

  return payload.token;
};

before(async () => {
  dbClient = new Client({ connectionString: process.env.DATABASE_URL });
  await dbClient.connect();

  testAdminUsername = `itest-admin-${Date.now()}`;
  testAdminPassword = `itest-pass-${Date.now()}`;
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(testAdminPassword, passwordSalt);

  await dbClient.query(
    `SELECT setval(
      pg_get_serial_sequence('users', 'id'),
      COALESCE((SELECT MAX(id) FROM users), 1)
    )`,
  );

  await dbClient.query(
    `INSERT INTO users (username, password_hash, password_salt, role, created_at)
     VALUES ($1, $2, $3, 'admin', NOW())
     ON CONFLICT (username) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           password_salt = EXCLUDED.password_salt,
           role = 'admin'`,
    [testAdminUsername, passwordHash, passwordSalt],
  );

  spawnServer();
  await waitForServerReady();
});

after(async () => {
  await stopServer();
  if (dbClient) {
    if (testAdminUsername) {
      await dbClient.query('DELETE FROM users WHERE username = $1', [testAdminUsername]);
    }
    await dbClient.end();
  }
});

test('authenticated article create/update/delete persists to PostgreSQL', { timeout: 120000 }, async () => {
  const token = await loginAsAdmin();

  const uniqueToken = `itest-${Date.now()}`;
  const createPayload = {
    title: `Integration ${uniqueToken}`,
    summary: 'Created by integration test',
    content: '<p>create</p>',
    category: 'tech',
    author: 'Integration Test',
    readTime: 7,
    tags: ['integration', 'crud'],
    blocks: [],
    isFeatured: false,
    isBreaking: false,
    image: '',
  };

  let articleId;

  try {
    const createResponse = await fetch(`${BASE_URL}/articles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(createPayload),
    });

    const createBody = await createResponse.json().catch(() => ({}));
    assert.equal(createResponse.status, 201, `Create failed: ${JSON.stringify(createBody)}`);
    assert.ok(createBody.id, 'Expected created article id');

    articleId = createBody.id;

    const createdInDb = await dbClient.query(
      'SELECT a.id, a.title, a.summary, a.author, a.readtime, ac.category_slug FROM articles a LEFT JOIN article_categories ac ON a.id = ac.article_id WHERE a.id = $1',
      [articleId],
    );
    assert.equal(createdInDb.rowCount, 1, 'Created article missing in DB');
    assert.equal(createdInDb.rows[0].title, createPayload.title);
    assert.equal(createdInDb.rows[0].summary, createPayload.summary);
    assert.equal(createdInDb.rows[0].category_slug, createPayload.category);

    const updatePayload = {
      ...createPayload,
      id: articleId,
      title: `${createPayload.title} Updated`,
      summary: 'Updated by integration test',
      content: '<p>updated</p>',
      category: 'business',
      readTime: 9,
      tags: ['integration', 'updated'],
      slug: `${uniqueToken}-updated`,
      isFeatured: true,
    };

    const updateResponse = await fetch(`${BASE_URL}/articles/${articleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(updatePayload),
    });

    const updateBody = await updateResponse.json().catch(() => ({}));
    assert.equal(updateResponse.status, 200, `Update failed: ${JSON.stringify(updateBody)}`);

    const updatedInDb = await dbClient.query(
      'SELECT a.id, a.title, a.summary, a.content, a.readtime, a.isfeatured, ac.category_slug FROM articles a LEFT JOIN article_categories ac ON a.id = ac.article_id WHERE a.id = $1',
      [articleId],
    );

    assert.equal(updatedInDb.rowCount, 1, 'Updated article missing in DB');
    assert.equal(updatedInDb.rows[0].title, updatePayload.title);
    assert.equal(updatedInDb.rows[0].summary, updatePayload.summary);
    assert.equal(updatedInDb.rows[0].content, updatePayload.content);
    assert.equal(updatedInDb.rows[0].category_slug, updatePayload.category);
    assert.equal(updatedInDb.rows[0].readtime, updatePayload.readTime);
    assert.equal(updatedInDb.rows[0].isfeatured, true);

    const deleteResponse = await fetch(`${BASE_URL}/articles/${articleId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const deleteBody = await deleteResponse.json().catch(() => ({}));
    assert.equal(deleteResponse.status, 200, `Delete failed: ${JSON.stringify(deleteBody)}`);

    const deletedInDb = await dbClient.query('SELECT id FROM articles WHERE id = $1', [articleId]);
    assert.equal(deletedInDb.rowCount, 0, 'Article was not deleted from DB');
  } finally {
    if (articleId) {
      await dbClient.query('DELETE FROM articles WHERE id = $1', [articleId]);
    }
  }
});
