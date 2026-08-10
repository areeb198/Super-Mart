import React, { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../App';
import { FiSearch, FiPlus, FiMinus, FiTrash2, FiShoppingCart, FiX, FiClock, FiUser, FiDollarSign, FiPrinter } from 'react-icons/fi';

export default function POS() {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('flat');
  const [heldBills, setHeldBills] = useState([]);
  const [showHeldBills, setShowHeldBills] = useState(false);
  const barcodeRef = useRef(null);

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadHeldBills();
    if (barcodeRef.current) barcodeRef.current.focus();
  }, []);

  useEffect(() => {
    let filtered = products;
    if (selectedCategory) {
      filtered = filtered.filter(p => p.category_id === selectedCategory);
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.includes(q)) ||
        (p.name_urdu && p.name_urdu.toLowerCase().includes(q))
      );
    }
    setFilteredProducts(filtered);
  }, [products, search, selectedCategory]);

  const loadProducts = async () => {
    const result = await window.electronAPI.getProducts();
    setProducts(result);
  };

  const loadCategories = async () => {
    const result = await window.electronAPI.getCategories();
    setCategories(result);
  };

  const loadHeldBills = async () => {
    const result = await window.electronAPI.getHeldCarts();
    setHeldBills(result);
  };

  const handleBarcodeScan = async (barcode) => {
    if (!barcode) return;
    const product = await window.electronAPI.getProductByBarcode(barcode);
    if (product) {
      addToCart(product);
      setSearch('');
    }
  };

  const addToCart = (product) => {
    if (product.current_stock <= 0) {
      alert('Product out of stock!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.current_stock) {
          alert('Not enough stock!');
          return prev;
        }
        return prev.map(i =>
          i.product_id === product.id ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.unit_price } : i
        );
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        barcode: product.barcode,
        unit_price: product.sale_price,
        quantity: 1,
        tax_rate: product.tax_rate,
        tax_amount: product.sale_price * (product.tax_rate / 100),
        discount: 0,
        total: product.sale_price,
        stock: product.current_stock
      }];
    });
  };

  const updateCartQty = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.product_id === productId) {
        const newQty = item.quantity + delta;
        if (newQty <= 0) return null;
        if (newQty > item.stock) {
          alert('Not enough stock!');
          return item;
        }
        return { ...item, quantity: newQty, total: newQty * item.unit_price };
      }
      return item;
    }).filter(Boolean));
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(i => i.product_id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setDiscount(0);
    setPaidAmount('');
  };

  const getSubtotal = () => cart.reduce((sum, i) => sum + i.total, 0);
  const getTax = () => cart.reduce((sum, i) => sum + i.tax_amount * i.quantity, 0);
  const getDiscount = () => {
    const sub = getSubtotal();
    if (discountType === 'percent') return sub * (discount / 100);
    return discount;
  };
  const getTotal = () => getSubtotal() + getTax() - getDiscount();
  const getChange = () => {
    const paid = parseFloat(paidAmount) || 0;
    return paid - getTotal();
  };

  const handlePayment = async () => {
    const total = getTotal();
    const paid = parseFloat(paidAmount) || 0;

    if (paymentMethod === 'credit' && !selectedCustomer) {
      alert('Please select a customer for credit sale!');
      return;
    }

    if (paymentMethod === 'cash' && paid < total) {
      alert('Insufficient payment amount!');
      return;
    }

    if (paymentMethod === 'credit' && selectedCustomer) {
      const newBalance = selectedCustomer.current_balance + (total - paid);
      if (newBalance > selectedCustomer.credit_limit) {
        if (!window.confirm(`Customer credit limit exceed hoga!\nCurrent: PKR ${selectedCustomer.current_balance}\nLimit: PKR ${selectedCustomer.credit_limit}\nContinue?`)) {
          return;
        }
      }
    }

    const invoiceNumber = await window.electronAPI.generateInvoiceNumber();

    const sale = {
      invoice_number: invoiceNumber,
      customer_id: selectedCustomer?.id || null,
      user_id: user.id,
      subtotal: getSubtotal(),
      discount: getDiscount(),
      tax_amount: getTax(),
      total: total,
      paid_amount: paymentMethod === 'credit' ? paid : total,
      change_amount: paymentMethod === 'cash' ? Math.max(0, getChange()) : 0,
      payment_method: paymentMethod,
      items: cart.map(i => ({
        product_id: i.product_id,
        quantity: i.quantity,
        unit_price: i.unit_price,
        discount: i.discount,
        tax_amount: i.tax_amount * i.quantity,
        total: i.total
      }))
    };

    const result = await window.electronAPI.createSale(sale);
    if (result.success) {
      setShowPayment(false);
      clearCart();
      loadProducts();
      alert(`Sale completed!\nInvoice: ${invoiceNumber}\nTotal: PKR ${total}`);
    }
  };

  const handleHoldBill = async (slot) => {
    await window.electronAPI.holdCart({ slotNumber: slot, cartData: cart, customerId: selectedCustomer?.id });
    clearCart();
    loadHeldBills();
    setShowHeldBills(false);
  };

  const handleRecallBill = async (slot) => {
    const result = await window.electronAPI.recallCart(slot);
    if (result.success) {
      setCart(result.cartData);
      if (result.customerId) {
        const customer = await window.electronAPI.getCustomer(result.customerId);
        setSelectedCustomer(customer);
      }
      loadHeldBills();
      setShowHeldBills(false);
    }
  };

  const searchCustomers = async (q) => {
    setCustomerSearch(q);
    if (q.length >= 2) {
      const result = await window.electronAPI.searchCustomers(q);
      setCustomers(result);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleBarcodeScan(search);
    }
  };

  return (
    <div className="pos-layout" style={{ height: 'calc(100vh - 20px)', padding: 10 }}>
      {/* Products Section */}
      <div className="pos-products">
        <div className="pos-search-bar">
          <div className="search-box" style={{ flex: 1 }}>
            <FiSearch />
            <input
              ref={barcodeRef}
              type="text"
              className="form-control"
              placeholder="Scan barcode or search product..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              style={{ paddingLeft: 36 }}
            />
          </div>
          <button className="btn btn-secondary" onClick={() => setShowCustomerSearch(true)}>
            <FiUser /> {selectedCustomer ? selectedCustomer.name : 'Customer'}
          </button>
          <button className="btn btn-secondary" onClick={() => setShowHeldBills(true)}>
            <FiClock /> Hold ({heldBills.length})
          </button>
        </div>

        <div className="pos-categories">
          <div
            className={`category-chip ${!selectedCategory ? 'active' : ''}`}
            onClick={() => setSelectedCategory(null)}
          >All</div>
          {categories.map(cat => (
            <div
              key={cat.id}
              className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >{cat.name}</div>
          ))}
        </div>

        <div className="pos-product-grid">
          {filteredProducts.map(product => (
            <div key={product.id} className="product-card" onClick={() => addToCart(product)}>
              <div className="product-card-name">{product.name}</div>
              <div className="product-card-price">PKR {product.sale_price}</div>
              <div className={`product-card-stock ${product.current_stock <= product.min_stock ? 'low' : ''}`}>
                Stock: {product.current_stock}
              </div>
            </div>
          ))}
          {filteredProducts.length === 0 && (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <FiShoppingCart />
              <h3>No products found</h3>
              <p>Scan a barcode or search for products</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <div className="pos-cart">
        <div className="cart-header">
          <h3><FiShoppingCart /> Cart ({cart.length})</h3>
          <button className="btn btn-danger btn-sm" onClick={clearCart}>Clear</button>
        </div>

        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="cart-empty">
              <FiShoppingCart />
              <p>Cart is empty</p>
              <p style={{ fontSize: 12 }}>Scan barcode or click product</p>
            </div>
          ) : cart.map(item => (
            <div key={item.product_id} className="cart-item">
              <div className="cart-item-info">
                <div className="cart-item-name">{item.name}</div>
                <div className="cart-item-price">PKR {item.unit_price} each</div>
              </div>
              <div className="cart-item-qty">
                <button onClick={() => updateCartQty(item.product_id, -1)}>-</button>
                <span>{item.quantity}</span>
                <button onClick={() => updateCartQty(item.product_id, 1)}>+</button>
              </div>
              <div className="cart-item-total">PKR {item.total.toLocaleString()}</div>
              <button className="cart-item-remove" onClick={() => removeFromCart(item.product_id)}>
                <FiX />
              </button>
            </div>
          ))}
        </div>

        <div className="cart-footer">
          <div className="cart-summary">
            <div className="cart-row">
              <span>Subtotal</span>
              <span>PKR {getSubtotal().toLocaleString()}</span>
            </div>
            {getTax() > 0 && (
              <div className="cart-row">
                <span>Tax</span>
                <span>PKR {getTax().toLocaleString()}</span>
              </div>
            )}
            {getDiscount() > 0 && (
              <div className="cart-row text-success">
                <span>Discount</span>
                <span>- PKR {getDiscount().toLocaleString()}</span>
              </div>
            )}
            <div className="cart-row total">
              <span>Total</span>
              <span>PKR {getTotal().toLocaleString()}</span>
            </div>
          </div>

          {selectedCustomer && (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Customer: <strong>{selectedCustomer.name}</strong> | Balance: PKR {selectedCustomer.current_balance}
            </div>
          )}

          <div className="cart-actions">
            <button className="btn btn-warning" onClick={() => setShowPayment(true)} disabled={cart.length === 0}>
              <FiDollarSign /> Pay
            </button>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <h3 className="modal-title">Payment</h3>
              <button className="modal-close" onClick={() => setShowPayment(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 28, fontWeight: 700, textAlign: 'center', marginBottom: 20, color: 'var(--primary)' }}>
                PKR {getTotal().toLocaleString()}
              </div>

              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['cash', 'credit', 'mixed'].map(m => (
                    <button
                      key={m}
                      className={`btn ${paymentMethod === m ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setPaymentMethod(m)}
                      style={{ flex: 1, justifyContent: 'center', textTransform: 'capitalize' }}
                    >{m}</button>
                  ))}
                </div>
              </div>

              {(paymentMethod === 'cash' || paymentMethod === 'mixed') && (
                <>
                  <div className="form-group">
                    <label className="form-label">Amount Paid</label>
                    <input
                      type="number"
                      className="form-control"
                      value={paidAmount}
                      onChange={e => setPaidAmount(e.target.value)}
                      placeholder="Enter amount"
                      autoFocus
                    />
                  </div>
                  <div className="quick-cash">
                    {[100, 200, 500, 1000, 2000, 5000].map(amt => (
                      <button key={amt} className="quick-cash-btn" onClick={() => setPaidAmount(String(amt))}>
                        {amt}
                      </button>
                    ))}
                    <button className="quick-cash-btn" onClick={() => setPaidAmount(String(Math.ceil(getTotal())))}>
                      Exact
                    </button>
                  </div>
                  {parseFloat(paidAmount) > 0 && (
                    <div style={{ textAlign: 'center', padding: 10, background: getChange() >= 0 ? '#dcfce7' : '#fee2e2', borderRadius: 8, fontWeight: 600 }}>
                      Change: PKR {Math.abs(getChange()).toLocaleString()}
                    </div>
                  )}
                </>
              )}

              {paymentMethod === 'credit' && !selectedCustomer && (
                <div className="alert alert-warning">
                  Please select a customer first for credit sale!
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handlePayment}>
                <FiPrinter /> Complete Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Search Modal */}
      {showCustomerSearch && (
        <div className="modal-overlay" onClick={() => setShowCustomerSearch(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Select Customer</h3>
              <button className="modal-close" onClick={() => setShowCustomerSearch(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, phone, CNIC..."
                value={customerSearch}
                onChange={e => searchCustomers(e.target.value)}
                autoFocus
              />
              <div style={{ maxHeight: 300, overflowY: 'auto', marginTop: 10 }}>
                {customers.map(c => (
                  <div
                    key={c.id}
                    style={{ padding: 10, borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                    onClick={() => { setSelectedCustomer(c); setShowCustomerSearch(false); setCustomerSearch(''); }}
                  >
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.phone} | Balance: PKR {c.current_balance}</div>
                  </div>
                ))}
              </div>
              {selectedCustomer && (
                <button className="btn btn-secondary mt-2 w-full" onClick={() => { setSelectedCustomer(null); setCustomerSearch(''); }}>
                  Remove Customer
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Held Bills Modal */}
      {showHeldBills && (
        <div className="modal-overlay" onClick={() => setShowHeldBills(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Hold / Recall Bills</h3>
              <button className="modal-close" onClick={() => setShowHeldBills(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(slot => {
                  const held = heldBills.find(h => h.slot_number === slot);
                  return (
                    <div key={slot} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>Slot {slot}</div>
                      {held ? (
                        <>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>
                            {JSON.parse(held.cart_data).length} items
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => handleRecallBill(slot)}>Recall</button>
                            <button className="btn btn-danger btn-sm" onClick={async () => { await window.electronAPI.deleteHeldCart(slot); loadHeldBills(); }}>
                              <FiTrash2 />
                            </button>
                          </div>
                        </>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm w-full"
                          onClick={() => handleHoldBill(slot)}
                          disabled={cart.length === 0}
                        >Hold Here</button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
