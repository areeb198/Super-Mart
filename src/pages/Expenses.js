import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../App';
import { FiPlus, FiSearch, FiDollarSign } from 'react-icons/fi';

export default function Expenses() {
  const { user } = useContext(AuthContext);
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category: '', description: '', amount: 0, is_recurring: 0, recurring_period: '' });
  const [dailySummary, setDailySummary] = useState([]);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [e, c, d] = await Promise.all([
      window.electronAPI.getExpenses({}),
      window.electronAPI.getExpenseCategories(),
      window.electronAPI.getDailyExpenses()
    ]);
    setExpenses(e);
    setCategories(c);
    setDailySummary(d);
  };

  const loadFiltered = async () => {
    if (dateFrom && dateTo) {
      const e = await window.electronAPI.getExpenses({ from: dateFrom, to: dateTo });
      setExpenses(e);
    }
  };

  const save = async () => {
    if (!form.category || !form.amount) return;
    await window.electronAPI.addExpense({ ...form, user_id: user.id });
    setShowModal(false);
    setForm({ category: '', description: '', amount: 0, is_recurring: 0, recurring_period: '' });
    loadAll();
  };

  const filtered = expenses.filter(e =>
    e.category?.toLowerCase().includes(search.toLowerCase()) ||
    e.description?.toLowerCase().includes(search.toLowerCase())
  );

  const totalExpenses = filtered.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Expenses</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><FiPlus /> Add Expense</button>
      </div>

      {dailySummary.length > 0 && (
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          {dailySummary.map(d => (
            <div key={d.category} className="stat-card">
              <div className="stat-icon red"><FiDollarSign /></div>
              <div className="stat-info">
                <h3>PKR {d.total?.toLocaleString()}</h3>
                <p>{d.category}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-header" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div className="search-box" style={{ width: 250 }}>
            <FiSearch />
            <input type="text" className="form-control" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="date" className="form-control" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            <span>to</span>
            <input type="date" className="form-control" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            <button className="btn btn-secondary" onClick={loadFiltered}>Filter</button>
          </div>
          <div style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 16 }}>
            Total: PKR {totalExpenses.toLocaleString()}
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Recurring</th></tr></thead>
            <tbody>
              {filtered.map(e => (
                <tr key={e.id}>
                  <td>{new Date(e.created_at).toLocaleDateString('en-PK')}</td>
                  <td><span className="badge badge-info">{e.category}</span></td>
                  <td>{e.description}</td>
                  <td className="text-danger font-bold">PKR {e.amount?.toLocaleString()}</td>
                  <td>{e.is_recurring ? <span className="badge badge-success">Yes</span> : '-'}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>No expenses found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <h3 className="modal-title">Add Expense</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-control" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input type="number" className="form-control" value={form.amount} onChange={e => setForm({...form, amount: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} />
              </div>
              <div className="form-group">
                <label className="form-label">Recurring?</label>
                <select className="form-control" value={form.is_recurring} onChange={e => setForm({...form, is_recurring: parseInt(e.target.value)})}>
                  <option value={0}>No</option>
                  <option value={1}>Yes</option>
                </select>
              </div>
              {form.is_recurring === 1 && (
                <div className="form-group">
                  <label className="form-label">Recurring Period</label>
                  <select className="form-control" value={form.recurring_period} onChange={e => setForm({...form, recurring_period: e.target.value})}>
                    <option value="">Select</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>Add Expense</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
