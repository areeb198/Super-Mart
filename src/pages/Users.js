import React, { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiUser } from 'react-icons/fi';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ username: '', password: '', full_name: '', role: 'cashier', phone: '' });

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    const result = await window.electronAPI.getUsers();
    setUsers(result);
  };

  const openAdd = () => { setEditUser(null); setForm({ username: '', password: '', full_name: '', role: 'cashier', phone: '' }); setShowModal(true); };
  const openEdit = (u) => { setEditUser(u); setForm({ username: u.username, password: '', full_name: u.full_name, role: u.role, phone: u.phone || '', is_active: u.is_active }); setShowModal(true); };

  const save = async () => {
    if (!form.username || !form.full_name) return;
    if (editUser && !form.password) delete form.password;
    if (editUser) {
      await window.electronAPI.updateUser({ ...form, id: editUser.id });
    } else {
      if (!form.password) return;
      await window.electronAPI.addUser(form);
    }
    setShowModal(false);
    loadUsers();
  };

  const toggleActive = async (u) => {
    await window.electronAPI.updateUser({ ...u, is_active: u.is_active ? 0 : 1 });
    loadUsers();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>User Management</h2>
        <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add User</button>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <table>
            <thead><tr><th>Username</th><th>Full Name</th><th>Role</th><th>Phone</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td><strong>{u.username}</strong></td>
                  <td>{u.full_name}</td>
                  <td><span className={`badge badge-${u.role === 'admin' ? 'danger' : u.role === 'cashier' ? 'info' : 'secondary'}`} style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                  <td>{u.phone}</td>
                  <td><span className={`badge badge-${u.is_active ? 'success' : 'danger'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td>{u.last_login ? new Date(u.last_login).toLocaleString('en-PK') : 'Never'}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)} style={{ marginRight: 4 }}><FiEdit2 /></button>
                    <button className={`btn btn-sm ${u.is_active ? 'btn-warning' : 'btn-success'}`} onClick={() => toggleActive(u)}>
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <h3 className="modal-title">{editUser ? 'Edit User' : 'Add User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input type="text" className="form-control" value={form.username} onChange={e => setForm({...form, username: e.target.value})} disabled={!!editUser} />
              </div>
              <div className="form-group">
                <label className="form-label">{editUser ? 'New Password (leave blank to keep)' : 'Password *'}</label>
                <input type="password" className="form-control" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" className="form-control" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-control" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    <option value="admin">Admin</option>
                    <option value="cashier">Cashier</option>
                    <option value="accountant">Accountant</option>
                    <option value="helper">Helper</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-control" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{editUser ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
