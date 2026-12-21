const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const request = require('supertest');

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
const app = require('../src/app');

const userId = '507f1f77bcf86cd799439011';
let token;

before(() => {
  token = jwt.sign({ userId }, process.env.JWT_SECRET);
});

after(async () => {
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

test('rejects invalid registration without touching the database', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: ' ', email: 'not-an-email', password: 'short' });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /Name, valid email, and password/);
});

test('rejects login with missing credentials', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'person@example.edu' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Email and password are required');
});

test('requires a bearer token before allowing item creation', async () => {
  const response = await request(app)
    .post('/api/items')
    .field('type', 'FOUND');

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Authentication required');
});

test('rejects unsupported feed types and invalid location filters', async (t) => {
  await t.test('unsupported type', async () => {
    const response = await request(app).get('/api/items').query({ type: 'MISSING' });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Invalid item type');
  });

  await t.test('partial coordinate pair', async () => {
    const response = await request(app).get('/api/items').query({ lat: '12.5' });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Both lat and lng are required for location filtering');
  });

  await t.test('invalid radius', async () => {
    const response = await request(app).get('/api/items').query({
      lat: '12.5',
      lng: '77.5',
      dist: '0'
    });
    assert.equal(response.status, 400);
    assert.match(response.body.error, /dist must be greater than 0/);
  });
});

test('rejects malformed or incomplete claim submissions before database access', async (t) => {
  await t.test('invalid item id', async () => {
    const response = await request(app)
      .post('/api/items/not-an-id/claim')
      .set('Authorization', `Bearer ${token}`)
      .send({ answer: 'A unique detail' });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Invalid item id');
  });

  await t.test('missing answer', async () => {
    const response = await request(app)
      .post('/api/items/507f1f77bcf86cd799439012/claim')
      .set('Authorization', `Bearer ${token}`)
      .send({ answer: ' ' });
    assert.equal(response.status, 400);
    assert.match(response.body.error, /claim answer/);
  });

  await t.test('invalid review decision', async () => {
    const response = await request(app)
      .patch('/api/items/507f1f77bcf86cd799439012/claims/507f1f77bcf86cd799439013')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PENDING' });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'status must be APPROVED or REJECTED');
  });
});
