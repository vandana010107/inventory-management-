// static/script.js
document.addEventListener('DOMContentLoaded', () => {

  /* ---------------------- Toast (top-right) ---------------------- */
  const toastContainer = document.createElement('div');
  toastContainer.id = 'toast-container';
  toastContainer.style.position = 'fixed';
  toastContainer.style.top = '20px';
  toastContainer.style.right = '20px';
  toastContainer.style.zIndex = '9999';
  toastContainer.style.display = 'flex';
  toastContainer.style.flexDirection = 'column';
  toastContainer.style.gap = '10px';
  document.body.appendChild(toastContainer);

  function showToast(message, type='success') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerText = message;
    t.style.padding = '10px 14px';
    t.style.borderRadius = '8px';
    t.style.boxShadow = '0 4px 8px rgba(0,0,0,0.12)';
    t.style.minWidth = '180px';
    t.style.maxWidth = '320px';
    t.style.color = '#fff';
    t.style.fontWeight = '600';
    t.style.opacity = '0';
    t.style.transform = 'translateX(100%)';
    if (type === 'success') t.style.background = 'rgba(46, 204, 113, 0.9)';
    if (type === 'error') t.style.background = 'rgba(231, 76, 60, 0.95)';
    if (type === 'info') t.style.background = 'rgba(52, 152, 219, 0.95)';

    toastContainer.appendChild(t);

    requestAnimationFrame(() => {
      t.style.transition = 'transform 300ms ease, opacity 300ms ease';
      t.style.opacity = '1';
      t.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(100%)';
      setTimeout(() => t.remove(), 300);
    }, 3500);
  }

  /* ---------------------- Helper ---------------------- */
  function safeJSON(res) {
    return res.ok ? res.json().catch(()=>null) : null;
  }

  function escapeHtml(unsafe){
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(s){
    return escapeHtml(s).replace(/"/g, '&quot;');
  }

  /* ---------------------- INVENTORY ---------------------- */
  (function inventoryModule(){
    const itemForm = document.getElementById('itemForm');
    const itemsTable = document.getElementById('itemsTableBody');

    if (!itemForm || !itemsTable) return;

    async function loadItems(){
      try {
        const res = await fetch('/api/items');
        const items = await res.json();
        itemsTable.innerHTML = '';
        items.forEach(item => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${escapeHtml(item.name)}</td>
            <td>${escapeHtml(String(item.quantity))}</td>
            <td>${escapeHtml(item.added_on || '')}</td>
            <td><button class="delete" type="button" data-id="${item.id}">Delete</button></td>
            <td>
              <button class="manage" type="button" data-name="${escapeAttr(item.name)}" data-qty="${escapeAttr(String(item.quantity))}" data-action="supplier">Supplier</button>
              <button class="manage" type="button" data-name="${escapeAttr(item.name)}" data-qty="${escapeAttr(String(item.quantity))}" data-action="warranty">Warranty</button>
            </td>
          `;
          itemsTable.appendChild(tr);
        });
      } catch (err) {
        console.error('Failed to load items', err);
        showToast('Failed to load items', 'error');
      }
    }

    itemForm.addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const quantity = parseInt(document.getElementById('quantity').value);

      if (!name || isNaN(quantity) || quantity <= 0) {
        showToast('Enter valid name and quantity', 'error');
        return;
      }

      try {
        const res = await fetch('/api/items', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ name, quantity })
        });
        if (res.ok) {
          await loadItems();
          showToast('Item added');
          itemForm.reset();
        } else {
          showToast('Failed to add item', 'error');
        }
      } catch {
        showToast('Error adding item', 'error');
      }
    });

    itemsTable.addEventListener('click', async e => {
      const del = e.target.closest('.delete');
      if (del) {
        const id = del.dataset.id;
        if (!confirm('Delete this item?')) return;
        const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
        if (res.ok) {
          await loadItems();
          showToast('Item deleted');
        }
      }

      const manage = e.target.closest('.manage');
      if (manage) {
        const action = manage.dataset.action;
        const name = manage.dataset.name;
        const qty = manage.dataset.qty;
        if (action === 'supplier')
          window.location.href = `/suppliers?item=${encodeURIComponent(name)}&quantity=${encodeURIComponent(qty)}`;
        else if (action === 'warranty')
          window.location.href = `/warranty?item=${encodeURIComponent(name)}&quantity=${encodeURIComponent(qty)}`;
      }
    });

    loadItems();
  })();

  /* ---------------------- SUPPLIERS ---------------------- */
  (function suppliersModule(){
    const supplierForm = document.getElementById('supplierForm');
    const suppliersTable = document.getElementById('suppliersTableBody');
    if (!supplierForm || !suppliersTable) return;

    const urlParams = new URLSearchParams(window.location.search);
    const itemParam = urlParams.get('item') || '';
    const qtyParam = urlParams.get('quantity') || '';

    async function loadSuppliers(){
      try {
        const res = await fetch('/api/suppliers');
        const list = await res.json();
        suppliersTable.innerHTML = '';
        list.forEach(s => {
          const tr = document.createElement('tr');
          // FIXED: Proper column order
          tr.innerHTML = `
            <td>${escapeHtml(s.item || '')}</td>
            <td>${escapeHtml(String(s.quantity || ''))}</td>
            <td>${escapeHtml(s.name || '')}</td>
            <td>${escapeHtml(s.category || '')}</td>
            <td>${escapeHtml(s.email || '')}</td>
            <td>${escapeHtml(s.phone || '')}</td>
            <td><button class="delete" type="button" data-id="${s.id}">Delete</button></td>
          `;
          suppliersTable.appendChild(tr);
        });
      } catch (err) {
        showToast('Failed to load suppliers', 'error');
      }
    }

    supplierForm.addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('supplierName').value.trim();
      const category = document.getElementById('category').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();

      if (!name || !category || !email || !phone) {
        showToast('Please fill all supplier fields', 'error');
        return;
      }

      const data = { item: itemParam, quantity: qtyParam, name, category, email, phone };

      try {
        const res = await fetch('/api/suppliers', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify(data)
        });
        if (res.ok) {
          await loadSuppliers();
          supplierForm.reset();
          showToast('Supplier added');
        } else {
          showToast('Failed to add supplier', 'error');
        }
      } catch {
        showToast('Error adding supplier', 'error');
      }
    });

    suppliersTable.addEventListener('click', async e => {
      const del = e.target.closest('.delete');
      if (del) {
        const id = del.dataset.id;
        if (!confirm('Delete this supplier?')) return;
        const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
        if (res.ok) {
          await loadSuppliers();
          showToast('Supplier deleted');
        } else {
          showToast('Failed to delete supplier', 'error');
        }
      }
    });

    loadSuppliers();
  })();

  /* ---------------------- WARRANTY ---------------------- */
  (function warrantyModule(){
    const warrantyForm = document.getElementById('warrantyForm');
    const warrantyTable = document.getElementById('warrantyTableBody');
    if (!warrantyForm || !warrantyTable) return;

    const urlParams = new URLSearchParams(window.location.search);
    const itemParam = urlParams.get('item') || '';
    const qtyParam = urlParams.get('quantity') || '';
    document.getElementById('itemName').value = itemParam;
    document.getElementById('quantity').value = qtyParam;

    async function loadWarranties(){
      try {
        const res = await fetch('/api/warranties');
        const list = await res.json();
        warrantyTable.innerHTML = '';
        const today = new Date();
        list.forEach(w => {
          const expiry = w.expiryDate ? new Date(w.expiryDate) : null;
          const expired = expiry && expiry < today;
          const tr = document.createElement('tr');
          if (expired) tr.classList.add('expired');
          tr.innerHTML = `
            <td>${escapeHtml(w.item || '')}</td>
            <td>${escapeHtml(String(w.quantity || ''))}</td>
            <td>${escapeHtml(w.purchaseDate || '')}</td>
            <td>${escapeHtml(w.warrantyPeriod || '')}</td>
            <td>${escapeHtml(w.expiryDate || '')}</td>
            <td>${escapeHtml(w.status || '')}</td>
            <td><button class="delete" type="button">Delete</button></td>
          `;
          warrantyTable.appendChild(tr);
          if (expired) showToast(`Warranty expired: ${w.item}`, 'info');
        });
      } catch {
        showToast('Failed to load warranties', 'error');
      }
    }

    warrantyForm.addEventListener('submit', async e => {
      e.preventDefault();
      const purchaseDate = document.getElementById('purchaseDate').value;
      const warrantyPeriod = document.getElementById('warrantyPeriod').value;
      const expiryDate = document.getElementById('expiryDate').value;
      const item = document.getElementById('itemName').value;
      const quantity = document.getElementById('quantity').value;
      const status = (new Date(expiryDate) >= new Date()) ? 'Active' : 'Expired';

      const data = { item, quantity, purchaseDate, warrantyPeriod, expiryDate, status };

      const res = await fetch('/api/warranties', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(data)
      });

      if (res.ok) {
        await loadWarranties();
        warrantyForm.reset();
        document.getElementById('itemName').value = itemParam;
        document.getElementById('quantity').value = qtyParam;
        showToast('Warranty added');
      } else {
        showToast('Failed to add warranty', 'error');
      }
    });

    warrantyTable.addEventListener('click', e => {
      const del = e.target.closest('.delete');
      if (del) {
        del.closest('tr').remove();
        showToast('Warranty removed from view');
      }
    });

    loadWarranties();
  })();

});
