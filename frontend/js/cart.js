function getGuestCart() {
  try {
    const cart = JSON.parse(localStorage.getItem('els_guest_cart') || '[]');
    return Array.isArray(cart) ? cart : [];
  } catch (err) {
    console.error('Failed to read guest cart:', err);
    showToast('Could not load the saved guest cart.', 'error');
    return [];
  }
}

function saveGuestCart(cart) {
  try {
    localStorage.setItem('els_guest_cart', JSON.stringify(cart));
    return true;
  } catch (err) {
    console.error('Failed to save guest cart:', err);
    showToast('Could not save your guest cart.', 'error');
    return false;
  }
}

async function addToCart(backendId) {
  const token = getAuthToken();
  const prod = allProducts.find(p => p.__backendId === backendId);
  if (!prod) return;

  if (!token) {
    const guestCart = getGuestCart();
    const item = guestCart.find(entry => entry.product_id === backendId);
    if (item) {
      item.quantity += 1;
    } else {
      guestCart.push({
        product_id: backendId,
        name: prod.name,
        price: Number(prod.price) || 0,
        quantity: 1,
        image_url: prod.primary_image || prod.image_data || prod.images?.[0] || ''
      });
    }
    if (saveGuestCart(guestCart)) {
      showToast('✓ ' + prod.name + ' added to your guest cart!');
      updateCartBadge();
    }
    return;
  }

  try {
    const res = await fetch(window.API_BASE + '/cart/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ product_id: backendId })
    });

    const data = await res.json();

    if (data.success) {
      showToast('✓ ' + prod.name + ' added to cart!');
      updateCartBadge();
    } else {
      showToast(data.message || 'Failed to add to cart');
    }
  } catch (err) {
    console.error('Add to cart error:', err);
    showToast('Failed to add to cart');
  }
}

async function removeFromCart(backendId) {
  const token = getAuthToken();
  if (!token) {
    const cart = getGuestCart().filter(item => item.product_id !== backendId);
    if (saveGuestCart(cart)) renderCart();
    updateCartBadge();
    return;
  }

  try {
    const res = await fetch(window.API_BASE + '/cart/item/' + backendId, {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + token }
    });

    const data = await res.json();

    if (data.success) {
      updateCartBadge();
      renderCart();
    } else {
      showToast(data.message || 'Failed to remove item');
    }
  } catch (err) {
    console.error('Remove from cart error:', err);
    showToast('Failed to remove item');
  }
}

async function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  const token = getAuthToken();
  if (!token) {
    const count = getGuestCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    if (badge) {
      badge.textContent = count;
      badge.classList.toggle('hidden', count === 0);
    }
    return;
  }

  try {
    const res = await fetch(window.API_BASE + '/cart', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const data = await res.json();

    if (data.success && badge) {
      const count = data.count || 0;
      badge.textContent = count;
      badge.classList.toggle('hidden', count === 0);
    }
  } catch (err) {
    console.error('Update badge error:', err);
  }
}

async function renderCart() {
  const container = document.getElementById('cart-items');
  const summary = document.getElementById('cart-summary');
  const token = getAuthToken();

  if (!token) {
    const cart = getGuestCart();
    if (!cart.length) {
      container.innerHTML = '<p class="text-gray-400 text-center py-16">Your guest cart is empty. <button onclick="goTo(\'shop\')" class="underline font-semibold" style="color:#e94560;">Start shopping!</button></p>';
      if (summary) summary.classList.add('hidden');
      return;
    }

    let total = 0;
    container.innerHTML = cart.map(item => {
      const quantity = Number(item.quantity) || 1;
      const subtotal = (Number(item.price) || 0) * quantity;
      total += subtotal;
      const image = item.image_url || '';
      return `
      <div class="flex items-center gap-4 rounded-xl p-4" style="background:white;">
        <div class="w-20 h-20 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden flex items-center justify-center">${image ? '<img src="' + escHtml(image) + '" class="w-full h-full object-cover" alt="' + escHtml(item.name) + '" loading="lazy">' : '<span class="text-3xl">📦</span>'}</div>
        <div class="flex-1 min-w-0">
          <h4 class="font-bold text-sm" style="color:#1a1a2e;">${escHtml(item.name)}</h4>
          <p class="text-sm text-gray-500">$${(Number(item.price) || 0).toFixed(2)} × ${quantity}</p>
        </div>
        <span class="font-bold flex-shrink-0" style="color:#e94560;">$${subtotal.toFixed(2)}</span>
        <button onclick="removeFromCart('${escHtml(item.product_id)}')" class="text-gray-400 hover:text-red-500 p-1 flex-shrink-0" aria-label="Remove ${escHtml(item.name)}"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>`;
    }).join('');

    if (summary) summary.classList.remove('hidden');
    document.getElementById('cart-total').textContent = '$' + total.toFixed(2);
    lucide.createIcons();
    return;
  }

  try {
    const res = await fetch(window.API_BASE + '/cart', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const data = await res.json();

    if (!data.success || !data.cart || !data.cart.items || !data.cart.items.length) {
      container.innerHTML = '<p class="text-gray-400 text-center py-16">Your cart is empty. <button onclick="goTo(\'shop\')" class="underline font-semibold" style="color:#e94560;">Start shopping!</button></p>';
      if (summary) summary.classList.add('hidden');
      return;
    }

    if (summary) summary.classList.remove('hidden');
    let total = 0;

    container.innerHTML = data.cart.items.map(c => {
      const sub = c.price * c.quantity;
      total += sub;
      const imgUrl = c.image_url || '';
      return `
      <div class="flex items-center gap-4 rounded-xl p-4" style="background:white;">
        <div class="w-20 h-20 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden flex items-center justify-center">${imgUrl ? '<img src="'+imgUrl+'" class="w-full h-full object-cover" alt="'+escHtml(c.name)+'" loading="lazy">' : '<span class="text-3xl">📦</span>'}</div>
        <div class="flex-1 min-w-0">
          <h4 class="font-bold text-sm" style="color:#1a1a2e;">${escHtml(c.name)}</h4>
          <p class="text-sm text-gray-500">$${Number(c.price).toFixed(2)} × ${c.quantity}</p>
        </div>
        <span class="font-bold flex-shrink-0" style="color:#e94560;">$${sub.toFixed(2)}</span>
        <button onclick="removeFromCart('${c.product_id}')" class="text-gray-400 hover:text-red-500 p-1 flex-shrink-0"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>`;
    }).join('');

    document.getElementById('cart-total').textContent = '$' + total.toFixed(2);
    lucide.createIcons();
  } catch (err) {
    console.error('Render cart error:', err);
    container.innerHTML = '<p class="text-gray-400 text-center py-16">Failed to load cart. <button onclick="renderCart()" class="underline" style="color:#e94560;">Retry</button></p>';
    if (summary) summary.classList.add('hidden');
  }
}

async function syncGuestCartToAccount() {
  const token = getAuthToken();
  if (!token) return false;

  const cart = getGuestCart();
  while (cart.length) {
    const item = cart[0];
    try {
      const response = await fetch(window.API_BASE + '/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ product_id: item.product_id, quantity: item.quantity })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        showToast(data.message || `Could not transfer ${item.name} to your account cart.`, 'error');
        return false;
      }

      cart.shift();
      if (!saveGuestCart(cart)) return false;
    } catch (err) {
      console.error('Guest cart transfer failed:', err);
      showToast('Could not transfer your guest cart. Your items are still saved on this device.', 'error');
      return false;
    }
  }

  localStorage.removeItem('els_guest_cart');
  await updateCartBadge();
  return true;
}

function renderPayment() {
  loadPaymentPage();
}
