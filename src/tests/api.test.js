const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const connectDB = require('../config/db');
const seedDefaultUsers = require('../seed');
const { FinancialRecord } = require('../models/FinancialRecord');

let mongoServer;

// helper function to login and get token
async function login(username, password) {
  let response = await request(app)
    .post('/auth/login')
    .send({ username: username, password: password });
  return response.body.accessToken;
}

beforeAll(async function() {
  mongoServer = await MongoMemoryServer.create();
  let uri = mongoServer.getUri();
  await connectDB(uri);
  await seedDefaultUsers();
});

afterEach(async function() {
  // clean up records after each test
  await FinancialRecord.deleteMany({});
});

afterAll(async function() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

test('viewer cannot create records', async function() {
  let viewerToken = await login('viewer', 'Viewer@123');

  let response = await request(app)
    .post('/records')
    .set('Authorization', 'Bearer ' + viewerToken)
    .send({
      amount: 100,
      type: 'income',
      category: 'Salary',
      date: '2026-04-01',
      notes: 'monthly salary'
    });

  expect(response.statusCode).toBe(403);
});

test('admin can create record and analyst can read summary', async function() {
  let adminToken = await login('admin', 'Admin@123');

  // admin creates a record
  let createResponse = await request(app)
    .post('/records')
    .set('Authorization', 'Bearer ' + adminToken)
    .send({
      amount: 300,
      type: 'expense',
      category: 'Utilities',
      date: '2026-04-02',
      notes: 'bill'
    });

  expect(createResponse.statusCode).toBe(201);

  // analyst reads summary
  let analystToken = await login('analyst', 'Analyst@123');
  let summaryResponse = await request(app)
    .get('/dashboard/summary')
    .set('Authorization', 'Bearer ' + analystToken);

  expect(summaryResponse.statusCode).toBe(200);
  expect(summaryResponse.body).toHaveProperty('totalIncome');
  expect(summaryResponse.body).toHaveProperty('totalExpenses');
  expect(summaryResponse.body).toHaveProperty('netBalance');
});
