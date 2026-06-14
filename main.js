async function fetchProducts() {
    let res = await fetch('/products');
    let products = await res.json();

    const container = document.getElementById('products');
    container.innerHTML = '';

    const searchInput = document.getElementById('search');
    const categoryFilter = document.getElementById('categoryFilter');

    // Fill categories
    let categories = [...new Set(products.map(p => p.category).filter(c => c))];
    categoryFilter.innerHTML = '<option value="">All Categories</option>' + categories.map(c => `<option value="${c}">${c}</option>`).join('');

    function render(filteredProducts) {
        container.innerHTML = '';
        if(filteredProducts.length === 0) container.innerHTML = "<p>No products found</p>";
        filteredProducts.forEach(p => {
            container.innerHTML += `
                <div style="border:1px solid #ccc; padding:10px; margin:10px;">
                    <h3>${p.name}</h3>
                    <p>${p.description}</p>
                    <p>Price: ₹${p.price}</p>
                    <img src="${p.image}" width="100"><br>
                    <a href="product.html?id=${p._id}">View Details</a>
                    <button onclick="addToCart('${p._id}', '${p.name}', ${p.price})">Add to Cart</button>
                </div>
            `;
        });
    }

    render(products);

    // Search
    searchInput.addEventListener('input', () => {
        let filtered = products.filter(p => p.name.toLowerCase().includes(searchInput.value.toLowerCase()));
        if(categoryFilter.value) filtered = filtered.filter(p => p.category === categoryFilter.value);
        render(filtered);
    });

    // Filter by category
    categoryFilter.addEventListener('change', () => {
        let filtered = products;
        if(searchInput.value) filtered = filtered.filter(p => p.name.toLowerCase().includes(searchInput.value.toLowerCase()));
        if(categoryFilter.value) filtered = filtered.filter(p => p.category === categoryFilter.value);
        render(filtered);
    });
}

function addToCart(id, name, price) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart.push({ id, name, price });
    localStorage.setItem('cart', JSON.stringify(cart));
    alert("Added to cart!");
}

fetchProducts();
