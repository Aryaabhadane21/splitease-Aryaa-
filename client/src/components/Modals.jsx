import React from 'react';
import { X, Save, Trash2, PlusCircle } from 'lucide-react';

export function EditExpenseModal({
  editingExpense,
  activeGroup,
  editDesc,
  setEditDesc,
  editAmount,
  setEditAmount,
  editPaidBy,
  setEditPaidBy,
  editError,
  savingEdit,
  onClose,
  onSave,
}) {
  if (!editingExpense) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Edit Expense</h3>
          <button type="button" onClick={onClose} className="btn-icon" aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSave}>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input
              type="text"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="input-text"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Amount (₹)</label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="input-text"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Paid By</label>
            <select
              value={editPaidBy}
              onChange={(e) => setEditPaidBy(e.target.value)}
              className="select-box"
            >
              {activeGroup?.members.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {editError && (
            <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
              {editError}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="btn-primary">
              <Save size={15} />
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditGroupModal({
  editingGroup,
  editGroupName,
  setEditGroupName,
  editGroupMembers,
  setEditGroupMembers,
  editGroupError,
  savingGroup,
  onClose,
  onSave,
}) {
  if (!editingGroup) return null;

  const handleMemberChange = (idx, val) => {
    const next = [...editGroupMembers];
    next[idx] = val;
    setEditGroupMembers(next);
  };

  const handleAddSlot = () => {
    if (editGroupMembers.length < 6) {
      setEditGroupMembers([...editGroupMembers, '']);
    }
  };

  const handleRemoveSlot = (idx) => {
    if (editGroupMembers.length > 2) {
      setEditGroupMembers(editGroupMembers.filter((_, i) => i !== idx));
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Edit Group &amp; Members</h3>
          <button type="button" onClick={onClose} className="btn-icon" aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSave}>
          <div className="form-group">
            <label className="form-label">Group Name</label>
            <input
              type="text"
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
              className="input-text"
              required
            />
          </div>

          <div className="form-group">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.4rem',
              }}
            >
              <label className="form-label" style={{ marginBottom: 0 }}>
                Members ({editGroupMembers.length}/6)
              </label>
              {editGroupMembers.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddSlot}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <PlusCircle size={13} /> Add Member
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {editGroupMembers.map((member, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.4rem' }}>
                  <input
                    type="text"
                    placeholder={`Member #${idx + 1}`}
                    value={member}
                    onChange={(e) => handleMemberChange(idx, e.target.value)}
                    className="input-text"
                    required
                  />
                  {editGroupMembers.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(idx)}
                      className="btn-icon danger"
                      title="Remove member"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {editGroupError && (
            <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
              {editGroupError}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingGroup} className="btn-primary">
              <Save size={15} />
              {savingGroup ? 'Saving...' : 'Update Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
