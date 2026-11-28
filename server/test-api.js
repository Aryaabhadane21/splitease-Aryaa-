// Automated test for all 7 API routes in SplitEasy Week 2
import assert from 'assert';

const BASE_URL = `http://localhost:${process.env.PORT || 5001}/api`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  console.log('🧪 Starting API verification tests...\n');

  // Test 1: GET /api/people (initially empty or list)
  console.log('1. Testing GET /api/people...');
  const resPeopleInitial = await fetch(`${BASE_URL}/people`);
  assert.strictEqual(resPeopleInitial.status, 200);
  const peopleInitial = await resPeopleInitial.json();
  console.log('   ✅ GET /api/people responded with 200, count:', peopleInitial.length);

  // Test 2: POST /api/people (add Aman, Riya, Karan)
  console.log('\n2. Testing POST /api/people (add members)...');
  const resAman = await fetch(`${BASE_URL}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aman' }),
  });
  assert.strictEqual(resAman.status, 201);
  const aman = await resAman.json();
  console.log('   ✅ Added Aman, ID:', aman._id);

  const resRiya = await fetch(`${BASE_URL}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Riya' }),
  });
  assert.strictEqual(resRiya.status, 201);
  const riya = await resRiya.json();
  console.log('   ✅ Added Riya, ID:', riya._id);

  const resKaran = await fetch(`${BASE_URL}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Karan' }),
  });
  assert.strictEqual(resKaran.status, 201);
  const karan = await resKaran.json();
  console.log('   ✅ Added Karan, ID:', karan._id);

  // Test 2b: Duplicate rejection (400)
  console.log('\n2b. Testing POST /api/people duplicate rejection (400)...');
  const resDup = await fetch(`${BASE_URL}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'aman' }), // case-insensitive check
  });
  assert.strictEqual(resDup.status, 400);
  const dupErr = await resDup.json();
  console.log('   ✅ Correctly rejected duplicate name with 400:', dupErr.error);

  // Test 3: POST /api/expenses (valid)
  console.log('\n3. Testing POST /api/expenses (add expenses)...');
  const resExp1 = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Dinner', amount: 900, paidBy: 'Aman' }),
  });
  assert.strictEqual(resExp1.status, 201);
  const expDinner = await resExp1.json();
  console.log('   ✅ Added Dinner (₹900, Aman), ID:', expDinner._id);

  const resExp2 = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Snacks', amount: 300, paidBy: 'Riya' }),
  });
  assert.strictEqual(resExp2.status, 201);
  const expSnacks = await resExp2.json();
  console.log('   ✅ Added Snacks (₹300, Riya), ID:', expSnacks._id);

  // Test 3b: Validation rejects:
  // - missing description (400)
  // - amount <= 0 (400)
  // - unknown person (400)
  console.log('\n3b. Testing POST /api/expenses validation failures (400)...');
  const resBadDesc = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: '', amount: 100, paidBy: 'Aman' }),
  });
  assert.strictEqual(resBadDesc.status, 400);
  console.log('   ✅ Rejected empty description with 400');

  const resBadAmt = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Taxi', amount: -50, paidBy: 'Aman' }),
  });
  assert.strictEqual(resBadAmt.status, 400);
  console.log('   ✅ Rejected non-positive amount with 400');

  const resUnknownPerson = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Taxi', amount: 200, paidBy: 'GhostUser' }),
  });
  assert.strictEqual(resUnknownPerson.status, 400);
  const unknownErr = await resUnknownPerson.json();
  console.log('   ✅ Rejected unknown person with 400:', unknownErr.error);

  // Test 4: GET /api/expenses (newest first)
  console.log('\n4. Testing GET /api/expenses (newest first)...');
  const resGetExp = await fetch(`${BASE_URL}/expenses`);
  assert.strictEqual(resGetExp.status, 200);
  const allExpenses = await resGetExp.json();
  assert(allExpenses.length >= 2);
  console.log('   ✅ GET /api/expenses returned 200, newest item:', allExpenses[0].description);

  // Test 5: PUT /api/expenses/:id (edit expense)
  console.log('\n5. Testing PUT /api/expenses/:id...');
  const resPut = await fetch(`${BASE_URL}/expenses/${expSnacks._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 350, description: 'Evening Snacks' }),
  });
  assert.strictEqual(resPut.status, 200);
  const updatedExp = await resPut.json();
  assert.strictEqual(updatedExp.amount, 350);
  assert.strictEqual(updatedExp.description, 'Evening Snacks');
  console.log('   ✅ Updated expense to ₹350, description:', updatedExp.description);

  // Test 6: DELETE /api/expenses/:id
  console.log('\n6. Testing DELETE /api/expenses/:id...');
  const resDelExp = await fetch(`${BASE_URL}/expenses/${expSnacks._id}`, {
    method: 'DELETE',
  });
  assert.strictEqual(resDelExp.status, 200);
  console.log('   ✅ Successfully deleted expense');

  // Verify it is gone
  const resCheckExp = await fetch(`${BASE_URL}/expenses`);
  const checkExpList = await resCheckExp.json();
  assert(!checkExpList.some((e) => e._id === expSnacks._id));
  console.log('   ✅ Confirmed expense is deleted from list');

  // Test 7: DELETE /api/people/:id (cascade delete person and their expenses)
  console.log('\n7. Testing DELETE /api/people/:id (cascade deletion)...');
  const resDelAman = await fetch(`${BASE_URL}/people/${aman._id}`, {
    method: 'DELETE',
  });
  assert.strictEqual(resDelAman.status, 200);
  console.log('   ✅ Deleted Aman with 200');

  // Check that Aman's expense (Dinner) was cascade deleted
  const resPostCascadeExp = await fetch(`${BASE_URL}/expenses`);
  const remainingExpenses = await resPostCascadeExp.json();
  assert(!remainingExpenses.some((e) => e.paidBy === 'Aman'));
  console.log('   ✅ Confirmed Aman\'s expenses were cascade-deleted!');

  // Test 404 handler
  console.log('\nTesting 404 for non-existent IDs...');
  const res404 = await fetch(`${BASE_URL}/expenses/000000000000000000000000`, {
    method: 'DELETE',
  });
  assert.strictEqual(res404.status, 404);
  console.log('   ✅ Returned 404 when ID does not exist');

  console.log('\n🎉 ALL 7 ROUTES AND VALIDATIONS PASSED PERFECTLY!\n');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
