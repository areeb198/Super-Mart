import React, { useState, useEffect } from 'react';
import { FiSearch, FiPlus, FiEdit2, FiDollarSign, FiTruck } from 'react-icons/fi';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [editSupplier, setEditSupplier] = useState(null);
  const [paySupplier, setPaySupplier] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [form, setForm] = useState({ name: '', company: '', phone: '', address: '', cnic: '' });

  useEffect(() => { loadSuppliers(); }, []);

  const loadSuppliers = async () => {
    const result = await window.electronAPI.getSuppliers();
    setSuppliers(result);
  };

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.company && s.company.toLowerCase().includes(search.toLowerCase()))
  );

  const openAdd = () => { setEditSupplier(null); setForm({ name: '', company: '', phone: '', address: '', cnic: '' }); setShowModal(true); };
  const openEdit = (s) => { setEditSupplier(s); setForm({ name: s.name, company: s.company || '', phone: s.phone || '', address: s.address || '', cnic: s.cnic || '' }); setShowModal(true); };

  const save = async () => {
    if (!form.name) return;
    if (editSupplier) {
      await window.electronAPI.updateSupplier({ ...form, id: editSupplier.id });
    } else {
      await window.electronAPI.addSupplier(form);
    }
    setShowModal(false);
    loadSuppliers();
  };

  const handlePayment = async () => {
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0 || amount > paySupplier.outstanding_balance) return;
    await window.electronAPI.paySupplier({ supplierId: paySupplier.id, amount });
    setShowPayModal(false);
    setPayAmount('');
    loadSuppliers();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Suppliers</h2>
        <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add Supplier</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-box" style={{ width: 300 }}>
            <FiSearch />
            <input type="text" className="form-control" placeholder="Search suppliers..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Name</th><th>Company</th><th>Phone</th><th>Address</th><th>Outstanding</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.company}</td>
                  <td>{s.phone}</td>
                  <td>{s.address}</td>
                  <td className={s.outstanding_balance > 0 ? 'text-danger font-bold' : ''}>PKR {s.outstanding_balance?.toLocaleString()}</td>
                  <td>
                    <button className="btn btn-success btn-sm" onClick={() => { setPaySupplier(s); setShowPayModal(true); }} style={{ marginRight: 4 }}><FiDollarSign /></button>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)}><FiEdit2 /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editSupplier ? 'Edit Supplier' : 'Add Supplier'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name *</label><input type="text" className="form-control" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Company</label><input type="text" className="form-control" value={form.company} onChange={e => setForm({...form, company: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-control" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">CNIC</label><input type="text" className="form-control" value={form.cnic} onChange={e => setForm({...form, cnic: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><input type="text" className="form-control" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{editSupplier ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}

      {showPayModal && paySupplier && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3 className="modal-title">Pay Supplier</h3>
              <button className="modal-close" onClick={() => setShowPayModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{paySupplier.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Outstanding: PKR {paySupplier.outstanding_balance?.toLocaleString()}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Amount</label>
                <input type="number" className="form-control" value={payAmount} onChange={e => setPayAmount(e.target.value)} autoFocus />
              </div>
              <div className="quick-cash">
                {[5000, 10000, 25000, 50000].map(amt => (
                  <button key={amt} className="quick-cash-btn" onClick={() => setPayAmount(String(amt))}>{amt}</button>
                ))}
                <button className="quick-cash-btn" onClick={() => setPayAmount(String(paySupplier.outstanding_balance))}>Full</button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handlePayment}>Pay</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
