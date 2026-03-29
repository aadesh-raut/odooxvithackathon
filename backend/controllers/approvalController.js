const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/database');

function vote(req, res) {
  const { expenseId } = req.params;
  const { vote: voteValue, comment } = req.body;

  if (!['approve', 'reject'].includes(voteValue)) {
    return res.status(400).json({ error: 'Vote must be approve or reject' });
  }

  const expense = db.prepare('SELECT * FROM expenses WHERE id = ? AND company_id = ?')
    .get(expenseId, req.user.company_id);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  if (expense.status === 'approved' || expense.status === 'rejected') {
    return res.status(400).json({ error: 'Expense already finalized' });
  }

  const approvalReq = db.prepare('SELECT * FROM approval_requests WHERE expense_id = ?').get(expenseId);
  if (!approvalReq) return res.status(404).json({ error: 'No approval request found' });

  const flow = db.prepare('SELECT * FROM approval_flows WHERE id = ?').get(approvalReq.flow_id);
  const steps = JSON.parse(flow.steps);
  const currentStep = approvalReq.current_step;
  const stepConfig = steps[currentStep];

  // Check if user has right role for current step
  if (req.user.role !== stepConfig.role && req.user.role !== 'admin') {
    return res.status(403).json({ error: `Current step requires role: ${stepConfig.role}` });
  }

  // Check if already voted
  const existingVote = db.prepare(
    'SELECT id FROM approval_votes WHERE approval_request_id = ? AND approver_id = ? AND step = ?'
  ).get(approvalReq.id, req.user.id, currentStep);
  if (existingVote) return res.status(409).json({ error: 'Already voted on this step' });

  // Record vote
  db.prepare(`
    INSERT INTO approval_votes (id, approval_request_id, approver_id, step, vote, comment)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), approvalReq.id, req.user.id, currentStep, voteValue, comment || null);

  // Calculate votes for current step
  const stepVotes = db.prepare(
    'SELECT vote, COUNT(*) as count FROM approval_votes WHERE approval_request_id = ? AND step = ? GROUP BY vote'
  ).all(approvalReq.id, currentStep);

  const approveCount = stepVotes.find(v => v.vote === 'approve')?.count || 0;
  const rejectCount = stepVotes.find(v => v.vote === 'reject')?.count || 0;
  const totalVotes = approveCount + rejectCount;

  // 60% threshold rule
  const threshold = flow.threshold_percent / 100;
  const approveRate = totalVotes > 0 ? approveCount / totalVotes : 0;
  const rejectRate = totalVotes > 0 ? rejectCount / totalVotes : 0;

  let newStatus = expense.status;

  if (rejectRate > (1 - threshold)) {
    // Majority rejected — reject expense entirely
    db.prepare('UPDATE expenses SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run('rejected', expenseId);
    db.prepare('UPDATE approval_requests SET status = ? WHERE id = ?').run('rejected', approvalReq.id);
    newStatus = 'rejected';
  } else if (approveRate >= threshold) {
    // 60%+ approved — move to next step or final approve
    const nextStep = currentStep + 1;
    if (nextStep >= steps.length) {
      db.prepare('UPDATE expenses SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run('approved', expenseId);
      db.prepare('UPDATE approval_requests SET status = ?, current_step = ? WHERE id = ?')
        .run('approved', nextStep, approvalReq.id);
      newStatus = 'approved';
    } else {
      db.prepare('UPDATE approval_requests SET current_step = ? WHERE id = ?').run(nextStep, approvalReq.id);
      newStatus = 'in_review';
    }
  }

  const updatedExpense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
  const allVotes = db.prepare(`
    SELECT av.*, u.name as approver_name, u.role as approver_role
    FROM approval_votes av JOIN users u ON av.approver_id = u.id
    WHERE av.approval_request_id = ?
  `).all(approvalReq.id);

  res.json({
    message: `Vote recorded: ${voteValue}`,
    expense: updatedExpense,
    votes: allVotes,
    stepSummary: { approveCount, rejectCount, totalVotes, approveRate: Math.round(approveRate * 100) }
  });
}

function getPendingApprovals(req, res) {
  const { company_id, role } = req.user;
  const flow = db.prepare('SELECT * FROM approval_flows WHERE company_id = ? LIMIT 1').get(company_id);
  if (!flow) return res.json([]);

  const steps = JSON.parse(flow.steps);
  const userStepIndex = steps.findIndex(s => s.role === role);
  if (userStepIndex === -1 && role !== 'admin') return res.json([]);

  let expenses;
  if (role === 'admin') {
    expenses = db.prepare(`
      SELECT e.*, u.name as submitter_name, ec.name as category_name,
             ar.id as ar_id, ar.current_step, ar.status as ar_status
      FROM expenses e
      JOIN users u ON e.submitted_by = u.id
      JOIN expense_categories ec ON e.category_id = ec.id
      JOIN approval_requests ar ON ar.expense_id = e.id
      WHERE e.company_id = ? AND e.status = 'in_review'
      ORDER BY e.created_at DESC
    `).all(company_id);
  } else {
    expenses = db.prepare(`
      SELECT e.*, u.name as submitter_name, ec.name as category_name,
             ar.id as ar_id, ar.current_step, ar.status as ar_status
      FROM expenses e
      JOIN users u ON e.submitted_by = u.id
      JOIN expense_categories ec ON e.category_id = ec.id
      JOIN approval_requests ar ON ar.expense_id = e.id
      WHERE e.company_id = ? AND e.status = 'in_review' AND ar.current_step = ?
      ORDER BY e.created_at DESC
    `).all(company_id, userStepIndex);
  }

  // Add vote info for each
  const result = expenses.map(exp => {
    const myVote = db.prepare(
      'SELECT * FROM approval_votes WHERE approval_request_id = ? AND approver_id = ? AND step = ?'
    ).get(exp.ar_id, req.user.id, exp.current_step);

    const stepVotes = db.prepare(
      'SELECT vote, COUNT(*) as count FROM approval_votes WHERE approval_request_id = ? AND step = ? GROUP BY vote'
    ).all(exp.ar_id, exp.current_step);

    return { ...exp, myVote, stepVotes };
  });

  res.json(result);
}

module.exports = { vote, getPendingApprovals };
