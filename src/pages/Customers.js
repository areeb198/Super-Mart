import React, { useState, useEffect } from 'react';
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiUser } from 'react-icons/fi';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', cnic: '', address: '', shop_location: '', credit_limit: 50000, current_balance: 0 });

  useEffect(() => { loadCustomers(); }, []);

  const loadCustomers = async () => {
    const result = await window.electronAPI.getCustomers();
    setCustomers(result);
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone && c.phone.includes(search)) ||
    (c.cnic && c.cnic.includes(search))
  );

  const openAdd = () => {
    setEditCustomer(null);
    setForm({ name: '', phone: '', cnic: '', address: '', shop_location: '', credit_limit: 50000, current_balance: 0 });
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditCustomer(c);
    setForm({ name: c.name, phone: c.phone || '', cnic: c.cnic || '', address: c.address || '', shop_location: c.shop_location || '', credit_limit: c.credit_limit, current_balance: c.current_balance, is_active: c.is_active });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name) return;
    if (editCustomer) {
      await window.electronAPI.updateCustomer({ ...form, id: editCustomer.id });
    } else {
      await window.electronAPI.addCustomer(form);
    }
    setShowModal(false);
    loadCustomers();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Customers</h2>
        <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add Customer</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-box" style={{ width: 300 }}>
            <FiSearch />
            <input type="text" className="form-control" placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>CNIC</th>
                <th>Address</th>
                <th>Balance</th>
                <th>Credit Limit</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.phone}</td>
                  <td>{c.cnic}</td>
                  <td>{c.address}</td>
                  <td className={c.current_balance > 0 ? 'text-danger font-bold' : ''}>PKR {c.current_balance?.toLocaleString()}</td>
                  <td>PKR {c.credit_limit?.toLocaleString()}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)} style={{ marginRight: 4 }}><FiEdit2 /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editCustomer ? 'Edit Customer' : 'New Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name *</label><input type="text" className="form-control" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-control" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">CNIC</label><input type="text" className="form-control" value={form.cnic} onChange={e => setForm({...form, cnic: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Credit Limit</label><input type="number" className="form-control" value={form.credit_limit} onChange={e => setForm({...form, credit_limit: parseFloat(e.target.value) || 0})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><input type="text" className="form-control" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Shop Location</label><input type="text" className="form-control" value={form.shop_location} onChange={e => setForm({...form, shop_location: e.target.value})} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{editCustomer ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
