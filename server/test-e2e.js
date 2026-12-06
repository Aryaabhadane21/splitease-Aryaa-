import assert from 'assert';

const API = 'http://localhost:5001/api';

async function runEndToEndTest() {
  console.log('🔄 Running Full End-to-End Multi-Tenant Isolation Test...\n');

  const ts = Date.now();
  const user1Email = `aryaa_e2e_${ts}@test.com`;
  const user2Email = `bob_e2e_${ts}@test.com`;

  // Step 1: Register Account 1 (Aryaa)
  console.log('1. Registering Account 1 (Aryaa)...');
  const reg1Res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Aryaa', email: user1Email, password: 'securePassword123' }),
  });
  assert.strictEqual(reg1Res.status, 201);
  const { token: token1, user: user1 } = await reg1Res.json();
  console.log('   ✅ Account 1 registered:', user1.email);

  // Step 2: Register Account 2 (Bob)
  console.log('2. Registering Account 2 (Bob)...');
  const reg2Res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bob', email: user2Email, password: 'securePassword456' }),
  });
  assert.strictEqual(reg2Res.status, 201);
  const { token: token2, user: user2 } = await reg2Res.json();
  console.log('   ✅ Account 2 registered:', user2.email);

  // Step 3: Account 1 creates group "Goa Trip"
  console.log('\n3. Account 1 creates group "Goa Trip" with members [Aman, Riya, Karan]...');
  const grpRes = await fetch(`${API}/groups`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({
      name: 'Goa Trip',
      members: ['Aman', 'Riya', 'Karan'],
    }),
  });
  assert.strictEqual(grpRes.status, 201);
  const group1 = await grpRes.json();
  console.log('   ✅ Group created:', group1.name, 'ID:', group1._id);

  // Step 4: Account 2 lists groups -> must be 0
  console.log('\n4. Verifying Account 2 cannot see Account 1\'s group...');
  const bobGrpsRes = await fetch(`${API}/groups`, {
    headers: { Authorization: `Bearer ${token2}` },
  });
  const bobGrps = await bobGrpsRes.json();
  assert.strictEqual(bobGrps.length, 0);
  console.log('   ✅ Account 2 sees 0 groups (Privacy verified!)');

  // Step 5: Account 2 guesses Account 1's group ID -> gets 404
  console.log('5. Verifying Account 2 receives 404 if probing Account 1\'s group ID...');
  const probeRes = await fetch(`${API}/groups/${group1._id}/expenses`, {
    headers: { Authorization: `Bearer ${token2}` },
  });
  assert.strictEqual(probeRes.status, 404);
  console.log('   ✅ Account 2 received 404 Not Found (cannot probe existence of other groups)');

  // Step 6: Account 1 adds expenses: Dinner (₹900, Aman), Snacks (₹300, Riya)
  console.log('\n6. Account 1 adds shared expenses to Goa Trip...');
  const exp1Res = await fetch(`${API}/groups/${group1._id}/expenses`, {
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
  assert.strictEqual(exp1Res.status, 201);
  const expDinner = await exp1Res.json();

  const exp2Res = await fetch(`${API}/groups/${group1._id}/expenses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({
      description: 'Snacks',
      amount: 300,
      paidBy: 'Riya',
      sharedBy: ['Aman', 'Riya', 'Karan'],
    }),
  });
  assert.strictEqual(exp2Res.status, 201);

  // Step 7: Fetch and verify math logic
  console.log('\n7. Verifying mathematical calculations inside the group...');
  const expListRes = await fetch(`${API}/groups/${group1._id}/expenses`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  const expList = await expListRes.json();
  const total = expList.reduce((acc, e) => acc + e.amount, 0);
  assert.strictEqual(total, 1200);
  const share = total / group1.members.length;
  assert.strictEqual(share, 400);

  // Aman paid 900 - 400 = +500 (Owed 500)
  // Riya paid 300 - 400 = -100 (Owes 100)
  // Karan paid 0 - 400 = -400 (Owes 400)
  console.log('   ✅ Math verified: Total = ₹1,200, Share = ₹400');
  console.log('   ✅ Aman: +₹500 (Is owed), Riya: -₹100 (Owes), Karan: -₹400 (Owes)');

  // Step 7b: Week 4 GET /api/groups/:id/settlements
  console.log('\n7b. Testing Week 4 GET /api/groups/:id/settlements...');
  const settleRes = await fetch(`${API}/groups/${group1._id}/settlements`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert.strictEqual(settleRes.status, 200);
  const settleData = await settleRes.json();
  assert.strictEqual(settleData.total, 1200);
  assert.strictEqual(settleData.sharePerPerson, 400);
  assert.deepStrictEqual(
    settleData.payments.map(({ from, to, amount }) => ({ from, to, amount })),
    [
      { from: 'Karan', to: 'Aman', amount: 400 },
      { from: 'Riya', to: 'Aman', amount: 100 },
    ]
  );
  console.log('   ✅ Settlements route returned exact payments: Karan -> Aman 400, Riya -> Aman 100');

  // Step 7c: Account 2 probing Account 1's settlements -> 404
  const probeSettleRes = await fetch(`${API}/groups/${group1._id}/settlements`, {
    headers: { Authorization: `Bearer ${token2}` },
  });
  assert.strictEqual(probeSettleRes.status, 404);
  console.log('   ✅ Account 2 probing settlements received 404 Not Found');

  // Step 7d: Stretch Goal Mark as Paid toggle
  const markPaidRes = await fetch(`${API}/groups/${group1._id}/settlements/mark-paid`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({ from: 'Karan', to: 'Aman', amount: 400 }),
  });
  assert.strictEqual(markPaidRes.status, 200);
  const markPaidData = await markPaidRes.json();
  assert.strictEqual(markPaidData.isPaid, true);

  const settleAfterPaid = await (
    await fetch(`${API}/groups/${group1._id}/settlements`, {
      headers: { Authorization: `Bearer ${token1}` },
    })
  ).json();
  assert.strictEqual(settleAfterPaid.payments[0].isPaid, true);
  console.log('   ✅ Stretch Goal: Mark as paid persisted in database');

  // Step 8: Edit Expense (PUT)
  console.log('\n8. Testing Stretch Goal PUT (Edit Expense)...');
  const putRes = await fetch(`${API}/groups/${group1._id}/expenses/${expDinner._id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`,
    },
    body: JSON.stringify({ description: 'Grand Dinner', amount: 960 }),
  });
  assert.strictEqual(putRes.status, 200);
  const updatedExp = await putRes.json();
  assert.strictEqual(updatedExp.amount, 960);
  console.log('   ✅ Expense successfully updated via PUT to ₹960');

  // Step 9: Unauthenticated request gets 401
  console.log('\n9. Testing request without Authorization header...');
  const noTokenRes = await fetch(`${API}/groups`);
  assert.strictEqual(noTokenRes.status, 401);
  console.log('   ✅ Request without token rejected with 401 Unauthorized');

  console.log('\n🎉 ALL END-TO-END CHECKS AND SECURITY CONSTRAINTS PASSED!\n');
}

runEndToEndTest().catch((err) => {
  console.error('❌ E2E test failed:', err);
  process.exit(1);
});
