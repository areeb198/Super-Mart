import React, { useState, useEffect } from 'react';
import { AuthContext } from '../App';
import { useContext } from 'react';
import { FiPlus, FiSearch, FiTrash2, FiTruck } from 'react-icons/fi';

export default function Purchases() {
  const { user } = useContext(AuthContext);
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [form, setForm] = useState({ supplier_id: '', notes: '', paid_amount: 0 });
  const [items, setItems] = useState([]);
  const [itemSearch, setItemSearch] = useState('');

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [p, s, pr] = await Promise.all([
      window.electronAPI.getPurchases({}),
      window.electronAPI.getSuppliers(),
      window.electronAPI.getProducts()
    ]);
    setPurchases(p);
    setSuppliers(s);
    setProducts(pr);
  };

  const loadFiltered = async () => {
    if (dateFrom && dateTo) {
      const p = await window.electronAPI.getPurchases({ from: dateFrom, to: dateTo });
      setPurchases(p);
    }
  };

  const addItem = (product) => {
    const existing = items.find(i => i.product_id === product.id);
    if (existing) {
      setItems(items.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.unit_price } : i));
    } else {
      setItems([...items, { product_id: product.id, name: product.name, unit_price: product.purchase_price, quantity: 1, discount: 0, tax_amount: 0, total: product.purchase_price }]);
    }
    setItemSearch('');
  };

  const updateItemQty = (idx, qty) => {
    if (qty <= 0) return;
    setItems(items.map((item, i) => i === idx ? { ...item, quantity: qty, total: qty * item.unit_price - item.discount } : item));
  };

  const updateItemPrice = (idx, price) => {
    setItems(items.map((item, i) => i === idx ? { ...item, unit_price: price, total: item.quantity * price - item.discount } : item));
  };

  const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx));

  const getSubtotal = () => items.reduce((sum, i) => sum + i.total, 0);
  const getTax = () => items.reduce((sum, i) => sum + i.tax_amount, 0);
  const getTotal = () => getSubtotal() + getTax();

  const savePurchase = async () => {
    if (items.length === 0) return;
    const invoiceNumber = await window.electronAPI.generatePurchaseInvoice();
    const purchase = {
      invoice_number: invoiceNumber,
      supplier_id: form.supplier_id || null,
      user_id: user.id,
      subtotal: getSubtotal(),
      discount: 0,
      tax_amount: getTax(),
      total: getTotal(),
      paid_amount: parseFloat(form.paid_amount) || 0,
      notes: form.notes,
      items
    };
    const result = await window.electronAPI.createPurchase(purchase);
    if (result.success) {
      setShowModal(false);
      setItems([]);
      setForm({ supplier_id: '', notes: '', paid_amount: 0 });
      loadAll();
      alert('Purchase saved successfully!');
    }
  };

  const filteredPurchases = purchases.filter(p =>
    p.invoice_number?.toLowerCase().includes(search.toLowerCase()) ||
    p.supplier_name?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
    (p.barcode && p.barcode.includes(itemSearch))
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Purchases</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><FiPlus /> New Purchase</button>
      </div>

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
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Invoice #</th><th>Supplier</th><th>Total</th><th>Paid</th><th>Date</th><th>Status</th></tr>
            </thead>
            <tbody>
              {filteredPurchases.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.invoice_number}</strong></td>
                  <td>{p.supplier_name || 'N/A'}</td>
                  <td>PKR {p.total?.toLocaleString()}</td>
                  <td>PKR {p.paid_amount?.toLocaleString()}</td>
                  <td>{new Date(p.created_at).toLocaleDateString('en-PK')}</td>
                  <td><span className={`badge badge-${p.status === 'completed' ? 'success' : 'warning'}`}>{p.status}</span></td>
                </tr>
              ))}
              {filteredPurchases.length === 0 && (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>No purchases found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 800 }}>
            <div className="modal-header">
              <h3 className="modal-title">New Purchase</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select className="form-control" value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                    <option value="">Select Supplier</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount Paid</label>
                  <input type="number" className="form-control" value={form.paid_amount} onChange={e => setForm({...form, paid_amount: e.target.value})} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Search Product to Add</label>
                <input type="text" className="form-control" placeholder="Type product name or barcode..." value={itemSearch} onChange={e => setItemSearch(e.target.value)} />
                {itemSearch && (
                  <div style={{ border: '1px solid var(--border)', borderRadius: 8, maxHeight: 150, overflowY: 'auto', marginTop: 4 }}>
                    {filteredProducts.slice(0, 5).map(p => (
                      <div key={p.id} style={{ padding: 8, cursor: 'pointer', borderBottom: '1px solid var(--border)' }} onClick={() => addItem(p)}>
                        {p.name} - PKR {p.purchase_price}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <table style={{ marginTop: 12 }}>
                <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.name}</td>
                      <td><input type="number" style={{ width: 80 }} value={item.unit_price} onChange={e => updateItemPrice(idx, parseFloat(e.target.value) || 0)} /></td>
                      <td><input type="number" style={{ width: 60 }} value={item.quantity} onChange={e => updateItemQty(idx, parseInt(e.target.value) || 1)} /></td>
                      <td>PKR {item.total.toLocaleString()}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => removeItem(idx)}><FiTrash2 /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ textAlign: 'right', marginTop: 12, fontSize: 18, fontWeight: 700 }}>
                Total: PKR {getTotal().toLocaleString()}
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Notes</label>
                <textarea className="form-control" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={savePurchase} disabled={items.length === 0}>Save Purchase</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
