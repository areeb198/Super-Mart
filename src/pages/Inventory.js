import React, { useState, useEffect } from 'react';
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiPackage, FiAlertTriangle } from 'react-icons/fi';

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [stockProduct, setStockProduct] = useState(null);
  const [stockAdj, setStockAdj] = useState({ type: 'add', quantity: 0, reason: '' });
  const [showAlerts, setShowAlerts] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [form, setForm] = useState({
    name: '', name_urdu: '', barcode: '', category_id: '', brand_id: '',
    purchase_price: 0, sale_price: 0, wholesale_price: 0, unit: 'Piece',
    tax_rate: 0, min_stock: 10, current_stock: 0, expiry_date: ''
  });

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [p, c, b] = await Promise.all([
      window.electronAPI.getProducts(),
      window.electronAPI.getCategories(),
      window.electronAPI.getBrands()
    ]);
    setProducts(p);
    setCategories(c);
    setBrands(b);
  };

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode && p.barcode.includes(search));
    const matchCat = !catFilter || p.category_id == catFilter;
    return matchSearch && matchCat;
  });

  const openAdd = () => {
    setEditProduct(null);
    setForm({ name: '', name_urdu: '', barcode: '', category_id: '', brand_id: '', purchase_price: 0, sale_price: 0, wholesale_price: 0, unit: 'Piece', tax_rate: 0, min_stock: 10, current_stock: 0, expiry_date: '' });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditProduct(p);
    setForm({
      name: p.name, name_urdu: p.name_urdu || '', barcode: p.barcode || '', category_id: p.category_id || '', brand_id: p.brand_id || '',
      purchase_price: p.purchase_price, sale_price: p.sale_price, wholesale_price: p.wholesale_price, unit: p.unit,
      tax_rate: p.tax_rate, min_stock: p.min_stock, current_stock: p.current_stock, expiry_date: p.expiry_date || ''
    });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name) return;
    if (editProduct) {
      await window.electronAPI.updateProduct({ ...form, id: editProduct.id });
    } else {
      await window.electronAPI.addProduct(form);
    }
    setShowModal(false);
    loadAll();
  };

  const handleStockAdj = async () => {
    if (!stockAdj.quantity || !stockAdj.reason) return;
    await window.electronAPI.updateStock({
      product_id: stockProduct.id,
      quantity: parseInt(stockAdj.quantity),
      type: stockAdj.type,
      reason: stockAdj.reason,
      user_id: JSON.parse(localStorage.getItem('supermart_user'))?.id
    });
    setShowStockModal(false);
    setStockAdj({ type: 'add', quantity: 0, reason: '' });
    loadAll();
  };

  const loadAlerts = async () => {
    const a = await window.electronAPI.getStockAlerts();
    setAlerts(a);
    setShowAlerts(true);
  };

  const deleteProduct = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      await window.electronAPI.deleteProduct(id);
      loadAll();
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Inventory Management</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-warning" onClick={loadAlerts}><FiAlertTriangle /> Stock Alerts</button>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add Product</button>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ gap: 12 }}>
          <div className="search-box" style={{ width: 300 }}>
            <FiSearch />
            <input type="text" className="form-control" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
          </div>
          <select className="form-control" style={{ width: 200 }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="table-container" style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>CP</th>
                <th>SP</th>
                <th>Stock</th>
                <th>Min Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td>{p.barcode}</td>
                  <td><strong>{p.name}</strong></td>
                  <td>{p.category_name}</td>
                  <td>{p.brand_name}</td>
                  <td>PKR {p.purchase_price}</td>
                  <td>PKR {p.sale_price}</td>
                  <td className={p.current_stock <= p.min_stock ? 'text-danger font-bold' : ''}>{p.current_stock} {p.unit}</td>
                  <td>{p.min_stock}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setStockProduct(p); setShowStockModal(true); }} style={{ marginRight: 4 }}>Stock</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)} style={{ marginRight: 4 }}><FiEdit2 /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteProduct(p.id)}><FiTrash2 /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="9" style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>No products found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3 className="modal-title">{editProduct ? 'Edit Product' : 'Add Product'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Product Name *</label><input type="text" className="form-control" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Urdu Name</label><input type="text" className="form-control" value={form.name_urdu} onChange={e => setForm({...form, name_urdu: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Barcode</label><input type="text" className="form-control" value={form.barcode} onChange={e => setForm({...form, barcode: e.target.value})} /></div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-control" value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}>
                    <option value="">Select</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <select className="form-control" value={form.brand_id} onChange={e => setForm({...form, brand_id: e.target.value})}>
                    <option value="">Select</option>
                    {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <select className="form-control" value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}>
                    {['Piece', 'Kg', 'Litre', 'Dozen', 'Pack', 'Carton'].map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Purchase Price (CP)</label><input type="number" className="form-control" value={form.purchase_price} onChange={e => setForm({...form, purchase_price: parseFloat(e.target.value) || 0})} /></div>
                <div className="form-group"><label className="form-label">Sale Price (SP)</label><input type="number" className="form-control" value={form.sale_price} onChange={e => setForm({...form, sale_price: parseFloat(e.target.value) || 0})} /></div>
                <div className="form-group"><label className="form-label">Wholesale Price</label><input type="number" className="form-control" value={form.wholesale_price} onChange={e => setForm({...form, wholesale_price: parseFloat(e.target.value) || 0})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Tax Rate (%)</label><input type="number" className="form-control" value={form.tax_rate} onChange={e => setForm({...form, tax_rate: parseFloat(e.target.value) || 0})} /></div>
                <div className="form-group"><label className="form-label">Min Stock</label><input type="number" className="form-control" value={form.min_stock} onChange={e => setForm({...form, min_stock: parseInt(e.target.value) || 0})} /></div>
                <div className="form-group"><label className="form-label">Opening Stock</label><input type="number" className="form-control" value={form.current_stock} onChange={e => setForm({...form, current_stock: parseInt(e.target.value) || 0})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Expiry Date</label><input type="date" className="form-control" value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{editProduct ? 'Update' : 'Add Product'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showStockModal && stockProduct && (
        <div className="modal-overlay" onClick={() => setShowStockModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3 className="modal-title">Stock Adjustment</h3>
              <button className="modal-close" onClick={() => setShowStockModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ padding: 12, background: 'var(--bg-primary)', borderRadius: 8, marginBottom: 16 }}>
                <strong>{stockProduct.name}</strong>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Current Stock: {stockProduct.current_stock} {stockProduct.unit}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Action</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['add', 'subtract', 'set'].map(t => (
                    <button key={t} className={`btn ${stockAdj.type === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setStockAdj({...stockAdj, type: t})} style={{ flex: 1, justifyContent: 'center', textTransform: 'capitalize' }}>{t}</button>
                  ))}
                </div>
              </div>
              <div className="form-group"><label className="form-label">Quantity</label><input type="number" className="form-control" value={stockAdj.quantity} onChange={e => setStockAdj({...stockAdj, quantity: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Reason *</label><input type="text" className="form-control" value={stockAdj.reason} onChange={e => setStockAdj({...stockAdj, reason: e.target.value})} placeholder="e.g., Physical count, Damage, etc." /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStockModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStockAdj}>Update Stock</button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Alerts Modal */}
      {showAlerts && (
        <div className="modal-overlay" onClick={() => setShowAlerts(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3 className="modal-title"><FiAlertTriangle /> Stock Alerts</h3>
              <button className="modal-close" onClick={() => setShowAlerts(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {alerts.length === 0 ? (
                <div className="empty-state"><p>All stock levels are good!</p></div>
              ) : (
                <table>
                  <thead><tr><th>Product</th><th>Category</th><th>Current Stock</th><th>Min Stock</th><th>Status</th></tr></thead>
                  <tbody>
                    {alerts.map(a => (
                      <tr key={a.id}>
                        <td><strong>{a.name}</strong></td>
                        <td>{a.category_name}</td>
                        <td className="text-danger font-bold">{a.current_stock}</td>
                        <td>{a.min_stock}</td>
                        <td>
                          {a.current_stock === 0 ? <span className="badge badge-danger">Out of Stock</span> :
                           a.expiry_date && new Date(a.expiry_date) <= new Date(Date.now() + 30*24*60*60*1000) ? <span className="badge badge-warning">Expiring Soon</span> :
                           <span className="badge badge-warning">Low Stock</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
