import React, { useState, useEffect } from 'react';
import { FiSearch, FiPlus, FiDollarSign, FiUser, FiPrinter } from 'react-icons/fi';

export default function Khata() {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', cnic: '', address: '', shop_location: '', credit_limit: 50000 });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    const result = await window.electronAPI.getAllBalances();
    setCustomers(result);
  };

  const selectCustomer = async (customer) => {
    setSelectedCustomer(customer);
    const stmt = await window.electronAPI.getKhataEntries(customer.id);
    setEntries(stmt);
  };

  const handlePayment = async () => {
    const amount = parseFloat(paymentAmount);
    if (!amount || amount <= 0) return;
    if (amount > selectedCustomer.current_balance) {
      alert('Payment amount exceeds balance!');
      return;
    }
    await window.electronAPI.addKhataPayment({ customerId: selectedCustomer.id, amount });
    setPaymentAmount('');
    setShowPayment(false);
    selectCustomer({ ...selectedCustomer, current_balance: selectedCustomer.current_balance - amount });
    loadCustomers();
  };

  const addCustomer = async () => {
    if (!newCustomer.name) return;
    await window.electronAPI.addCustomer(newCustomer);
    setShowAddCustomer(false);
    setNewCustomer({ name: '', phone: '', cnic: '', address: '', shop_location: '', credit_limit: 50000 });
    loadCustomers();
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone && c.phone.includes(search))
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Khata / Udhar Ledger</h2>
        <button className="btn btn-primary" onClick={() => setShowAddCustomer(true)}>
          <FiPlus /> New Customer
        </button>
      </div>

      <div className="khata-layout">
        {/* Customer List */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Customers with Balance</h3>
          </div>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
            <div className="search-box">
              <FiSearch />
              <input
                type="text"
                className="form-control"
                placeholder="Search customer..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
            </div>
          </div>
          <div className="khata-list">
            {filteredCustomers.length === 0 ? (
              <div className="empty-state">
                <FiUser />
                <h3>No customers found</h3>
                <p>All accounts are settled!</p>
              </div>
            ) : filteredCustomers.map(c => (
              <div
                key={c.id}
                className={`customer-card-khata ${selectedCustomer?.id === c.id ? 'active' : ''}`}
                onClick={() => selectCustomer(c)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4>{c.name}</h4>
                    <p>{c.phone}</p>
                  </div>
                  <div className="customer-balance">
                    PKR {c.current_balance?.toLocaleString()}
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 4 }}>
                  Limit: PKR {c.credit_limit?.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Khata Detail */}
        <div className="card khata-detail">
          {selectedCustomer ? (
            <>
              <div className="khata-header-info">
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 700 }}>{selectedCustomer.name}</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {selectedCustomer.phone} | {selectedCustomer.address}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Outstanding</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--danger)' }}>
                      PKR {selectedCustomer.current_balance?.toLocaleString()}
                    </div>
                  </div>
                  <button className="btn btn-success" onClick={() => setShowPayment(true)}>
                    <FiDollarSign /> Receive Payment
                  </button>
                </div>
              </div>

              <div className="khata-entries">
                <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr 100px 100px', gap: 12, padding: '10px 20px', borderBottom: '2px solid var(--border)', fontWeight: 600, fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>Date</span>
                  <span>Description</span>
                  <span style={{ textAlign: 'right' }}>Debit</span>
                  <span style={{ textAlign: 'right' }}>Credit</span>
                </div>
                {entries.length === 0 ? (
                  <div className="empty-state">
                    <p>No transactions yet</p>
                  </div>
                ) : entries.map(entry => (
                  <div key={entry.id} className={`khata-entry ${entry.type}`}>
                    <span>{new Date(entry.created_at).toLocaleDateString('en-PK')}</span>
                    <span>{entry.description}</span>
                    <span className="khata-amount" style={{ textAlign: 'right' }}>
                      {entry.type === 'credit' || entry.type === 'sale' ? `PKR ${entry.amount.toLocaleString()}` : ''}
                    </span>
                    <span className="khata-amount" style={{ textAlign: 'right' }}>
                      {entry.type === 'payment' || entry.type === 'return' ? `PKR ${entry.amount.toLocaleString()}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <FiBook style={{ width: 64, height: 64, opacity: 0.3 }} />
              <h3>Select a Customer</h3>
              <p>Click on a customer to view their Khata</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3 className="modal-title">Receive Payment</h3>
              <button className="modal-close" onClick={() => setShowPayment(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Outstanding Balance</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--danger)' }}>
                  PKR {selectedCustomer?.current_balance?.toLocaleString()}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Amount</label>
                <input
                  type="number"
                  className="form-control"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  placeholder="Enter amount"
                  autoFocus
                />
              </div>
              <div className="quick-cash">
                {[500, 1000, 2000, 5000].map(amt => (
                  <button key={amt} className="quick-cash-btn" onClick={() => setPaymentAmount(String(amt))}>
                    {amt}
                  </button>
                ))}
                <button className="quick-cash-btn" onClick={() => setPaymentAmount(String(selectedCustomer?.current_balance))}>
                  Full
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handlePayment}>
                <FiDollarSign /> Receive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div className="modal-overlay" onClick={() => setShowAddCustomer(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Customer</h3>
              <button className="modal-close" onClick={() => setShowAddCustomer(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-control" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-control" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">CNIC</label>
                  <input type="text" className="form-control" value={newCustomer.cnic} onChange={e => setNewCustomer({...newCustomer, cnic: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit</label>
                  <input type="number" className="form-control" value={newCustomer.credit_limit} onChange={e => setNewCustomer({...newCustomer, credit_limit: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input type="text" className="form-control" value={newCustomer.address} onChange={e => setNewCustomer({...newCustomer, address: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Shop Location</label>
                <input type="text" className="form-control" value={newCustomer.shop_location} onChange={e => setNewCustomer({...newCustomer, shop_location: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddCustomer(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addCustomer}>Add Customer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
