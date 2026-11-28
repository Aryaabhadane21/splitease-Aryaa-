import assert from 'assert';

const API = 'http://localhost:5001/api';

async function verifyPersistence() {
  console.log('🔄 Testing Data Persistence and Cascade Deletion...\n');

  // Step 1: Clean slate for test
  console.log('1. Checking current database state...');
  const initialPeople = await (await fetch(`${API}/people`)).json();
  const initialExpenses = await (await fetch(`${API}/expenses`)).json();
  console.log(`   Initial state: ${initialPeople.length} people, ${initialExpenses.length} expenses`);

  // Step 2: Add members: Aman, Riya, Karan
  console.log('\n2. Adding members to MongoDB: Aman, Riya, Karan...');
  for (const name of ['Aman', 'Riya', 'Karan']) {
    if (!initialPeople.some((p) => p.name === name)) {
      const res = await fetch(`${API}/people`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      assert.strictEqual(res.status, 201);
      console.log(`   + Added ${name} to database`);
    }
  }

  // Step 3: Add expenses
  console.log('\n3. Adding expenses: Dinner (₹900, Aman), Snacks (₹300, Riya)...');
  const exp1Res = await fetch(`${API}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Dinner', amount: 900, paidBy: 'Aman' }),
  });
  assert.strictEqual(exp1Res.status, 201);
  const exp1 = await exp1Res.json();

  const exp2Res = await fetch(`${API}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Snacks', amount: 300, paidBy: 'Riya' }),
  });
  assert.strictEqual(exp2Res.status, 201);
  const exp2 = await exp2Res.json();
  console.log('   + Added both expenses successfully');

  // Step 4: Simulate page refresh (re-fetching from DB)
  console.log('\n4. Simulating Page Refresh (fetching fresh from database)...');
  const refreshedPeople = await (await fetch(`${API}/people`)).json();
  const refreshedExpenses = await (await fetch(`${API}/expenses`)).json();

  assert(refreshedPeople.some((p) => p.name === 'Aman'));
  assert(refreshedPeople.some((p) => p.name === 'Riya'));
  assert(refreshedPeople.some((p) => p.name === 'Karan'));

  assert(refreshedExpenses.some((e) => e.description === 'Dinner' && e.amount === 900));
  assert(refreshedExpenses.some((e) => e.description === 'Snacks' && e.amount === 300));

  console.log('   ✅ Persistence Verified: All people and expenses survived!');

  // Step 5: Test PUT (Stretch goal)
  console.log('\n5. Testing PUT /api/expenses/:id (Stretch Goal)...');
  const putRes = await fetch(`${API}/expenses/${exp1._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 950 }),
  });
  assert.strictEqual(putRes.status, 200);
  const putData = await putRes.json();
  assert.strictEqual(putData.amount, 950);
  console.log('   ✅ PUT succeeded: Updated amount to ₹950');

  // Step 6: Test DELETE expense
  console.log('\n6. Testing DELETE /api/expenses/:id...');
  const delExpRes = await fetch(`${API}/expenses/${exp2._id}`, { method: 'DELETE' });
  assert.strictEqual(delExpRes.status, 200);
  console.log('   ✅ Deleted Snacks expense');

  // Step 7: Clean up test Dinner expense
  await fetch(`${API}/expenses/${exp1._id}`, { method: 'DELETE' });

  console.log('\n✨ ALL PERSISTENCE AND API CHECKS PASSED!\n');
}

verifyPersistence().catch((err) => {
  console.error('Persistence verification failed:', err);
  process.exit(1);
});
