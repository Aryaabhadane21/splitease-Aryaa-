import assert from 'assert';

const BASE_URL = 'http://localhost:5001/api';

async function runWeek3Tests() {
  console.log('🧪 Starting Week 3 Multi-User API Verification Tests...\n');

  const randomSuffix = Date.now();
  const user1Email = `aryaa_${randomSuffix}@example.com`;
  const user2Email = `bob_${randomSuffix}@example.com`;

  // 1. Register User 1
  console.log('1. Testing POST /api/auth/register (User 1)...');
  const resReg1 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aryaa Bhadane', email: user1Email, password: 'password123' }),
  });
  assert.strictEqual(resReg1.status, 201);
  const data1 = await resReg1.json();
  assert(data1.token, 'Token must be returned');
  assert.strictEqual(data1.user.email, user1Email);
  assert.strictEqual(data1.user.password, undefined, 'Password must never be returned');
  const token1 = data1.token;
  console.log('   ✅ Registered User 1, received JWT token');

  // 1b. Duplicate Registration Rejection (400)
  console.log('\n1b. Testing duplicate email registration rejection (400)...');
  const resDup = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aryaa Clone', email: user1Email, password: 'password123' }),
  });
  assert.strictEqual(resDup.status, 400);
  const dupData = await resDup.json();
  console.log('   ✅ Rejected duplicate email with friendly message:', dupData.error);

  // 2. Register User 2
  console.log('\n2. Testing POST /api/auth/register (User 2)...');
  const resReg2 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bob Smith', email: user2Email, password: 'password456' }),
  });
  assert.strictEqual(resReg2.status, 201);
  const data2 = await resReg2.json();
  const token2 = data2.token;
  console.log('   ✅ Registered User 2, received JWT token');

  // 3. Login Tests (Invalid & Valid)
  console.log('\n3. Testing POST /api/auth/login with wrong password...');
  const resBadLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user1Email, password: 'wrongpassword' }),
  });
  assert.strictEqual(resBadLogin.status, 400);
  console.log('   ✅ Rejected bad password with 400');

  console.log('   Testing POST /api/auth/login with valid credentials...');
  const resGoodLogin = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user1Email, password: 'password123' }),
  });
  assert.strictEqual(resGoodLogin.status, 200);
  const loginData = await resGoodLogin.json();
  assert(loginData.token);
  console.log('   ✅ Successful login returned token');

  // 4. Auth Middleware Tests (GET /api/auth/me)
  console.log('\n4. Testing GET /api/auth/me without token (401)...');
  const resNoAuth = await fetch(`${BASE_URL}/auth/me`);
  assert.strictEqual(resNoAuth.status, 401);
  console.log('   ✅ Request without token correctly returned 401');

  console.log('   Testing GET /api/auth/me with valid Bearer token...');
  const resAuthMe = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert.strictEqual(resAuthMe.status, 200);
  const meData = await resAuthMe.json();
  assert.strictEqual(meData.email, user1Email);
  console.log('   ✅ Returned logged-in user profile:', meData.name);

  // 5. User 1 creates group "Goa Trip"
  console.log('\n5. User 1 creates group "Goa Trip" with members [Aman, Riya, Karan]...');
  const resCreateGroup = await fetch(`${BASE_URL}/groups`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({
      name: 'Goa Trip 🏖️',
      members: ['Aman', 'Riya', 'Karan'],
    }),
  });
  assert.strictEqual(resCreateGroup.status, 201);
  const group1 = await resCreateGroup.json();
  assert.strictEqual(group1.members.length, 3);
  console.log('   ✅ Created group:', group1.name, 'ID:', group1._id);

  // 6. User 2 Group Isolation check
  console.log('\n6. Checking Group Isolation: User 2 lists their groups...');
  const resUser2Groups = await fetch(`${BASE_URL}/groups`, {
    headers: { Authorization: `Bearer ${token2}` },
  });
  assert.strictEqual(resUser2Groups.status, 200);
  const user2Groups = await resUser2Groups.json();
  assert.strictEqual(user2Groups.length, 0, 'User 2 must see 0 groups');
  console.log('   ✅ User 2 sees 0 groups (does not see User 1 groups)');

  // 7. Security Probe: User 2 tries to access User 1's group
  console.log('\n7. Security Test: User 2 tries to fetch User 1\'s group expenses...');
  const resProbe = await fetch(`${BASE_URL}/groups/${group1._id}/expenses`, {
    headers: { Authorization: `Bearer ${token2}` },
  });
  assert.strictEqual(resProbe.status, 404, 'Must return 404 so user cannot probe other groups');
  console.log('   ✅ Correctly returned 404 Not Found for someone else\'s group ID');

  // 8. User 1 adds expenses to Goa Trip
  console.log('\n8. User 1 adds expense: Dinner (₹900, Aman)...');
  const resAddExp = await fetch(`${BASE_URL}/groups/${group1._id}/expenses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({
      description: 'Dinner',
      amount: 900,
      paidBy: 'Aman',
      sharedBy: ['Aman', 'Riya', 'Karan'],
    }),
  });
  assert.strictEqual(resAddExp.status, 201);
  const expDinner = await resAddExp.json();
  console.log('   ✅ Added Dinner (₹900, Aman)');

  // 8b. Reject non-member payer
  console.log('\n8b. Testing rejection when paidBy is not in group members...');
  const resBadPayer = await fetch(`${BASE_URL}/groups/${group1._id}/expenses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({
      description: 'Taxi',
      amount: 400,
      paidBy: 'Stranger',
    }),
  });
  assert.strictEqual(resBadPayer.status, 400);
  const badPayerData = await resBadPayer.json();
  console.log('   ✅ Correctly rejected non-member payer with 400:', badPayerData.error);

  // 9. Edit Expense (PUT)
  console.log('\n9. Testing PUT /api/groups/:id/expenses/:expenseId...');
  const resEdit = await fetch(`${BASE_URL}/groups/${group1._id}/expenses/${expDinner._id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({ amount: 950 }),
  });
  assert.strictEqual(resEdit.status, 200);
  const editedExp = await resEdit.json();
  assert.strictEqual(editedExp.amount, 950);
  console.log('   ✅ Successfully updated expense amount to ₹950');

  // 10. Delete Expense
  console.log('\n10. Testing DELETE /api/groups/:id/expenses/:expenseId...');
  const resDelExp = await fetch(`${BASE_URL}/groups/${group1._id}/expenses/${expDinner._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert.strictEqual(resDelExp.status, 200);
  console.log('   ✅ Successfully deleted expense');

  // 11. Delete Group and Cascade
  console.log('\n11. Testing DELETE /api/groups/:id (Cascade delete)...');
  const resDelGroup = await fetch(`${BASE_URL}/groups/${group1._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert.strictEqual(resDelGroup.status, 200);
  console.log('   ✅ Group deleted successfully');

  console.log('\n🎉 ALL WEEK 3 MULTI-USER & AUTH TESTS PASSED!\n');
}

runWeek3Tests().catch((err) => {
  console.error('❌ Week 3 test failed:', err);
  process.exit(1);
});
