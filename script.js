// Backend Config
const API_BASE = window.location.origin.includes('file://') || window.location.origin === 'null' 
    ? 'http://localhost:3000/api' 
    : window.location.origin + '/api';
const ADMIN_PWD = 'admin'; // For demo purposes, we hardcode it or get it from sessionStorage
let cachedProducts = [];

async function fetchProducts() {
    try {
        const res = await fetch(`${API_BASE}/products`);
        if(res.ok) {
            cachedProducts = await res.json();
        } else {
            console.error('Failed to fetch products');
        }
    } catch(err) {
        console.error('API Error:', err);
    }
}

// Get all products from cache
function getProducts() {
    return cachedProducts;
}

// Keep initData for backward compatibility in existing code flow
async function initData() {
    await fetchProducts();
}

// Render Products
function renderProducts(productsToRender, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';
    
    if (productsToRender.length === 0) {
        container.innerHTML = '<p style="text-align:center; width:100%; grid-column: 1 / -1; padding: 40px;">Bu kategoride ürün bulunamadı.</p>';
        return;
    }

    productsToRender.forEach(product => {
        const productHtml = `
            <div class="product-card">
                <a href="product.html?id=${product.id}">
                    <div class="product-image">
                        <img src="${product.image}" alt="${product.name}" loading="lazy">
                    </div>
                    <div class="product-info" style="padding-bottom: 10px;">
                        <span class="product-brand">${product.brand}</span>
                        <h3 class="product-name">${product.name}</h3>
                    </div>
                </a>
            </div>
        `;
        container.innerHTML += productHtml;
    });

    // Re-apply hover animation logic for new cards
    const productCards = document.querySelectorAll('.product-card');
    productCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
            this.style.transition = 'transform 0.3s ease';
        });
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

// Setup Filters (Brand + Category)
let currentBrand = 'all';
let currentCategory = 'all';

function setupFilters() {
    const brandContainer = document.getElementById('brandFilters');
    const categoryContainer = document.getElementById('categoryFilters');
    if (!brandContainer) return;

    const products = getProducts();
    const brands = [...new Set(products.map(p => p.brand))].filter(Boolean);
    
    // 1. Render Brand Filters
    let brandHtml = `<button class="brand-filter-btn active" data-brand="all">Tümü</button>`;
    brands.forEach(brand => {
        brandHtml += `<button class="brand-filter-btn" data-brand="${brand}">${brand}</button>`;
    });
    brandContainer.innerHTML = brandHtml;

    // 2. Render Category Filters based on Current Brand
    renderCategoryFilters(products);

    // 3. Add Brand Click Listeners
    const brandButtons = document.querySelectorAll('.brand-filter-btn');
    brandButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            brandButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            currentBrand = this.getAttribute('data-brand');
            currentCategory = 'all'; // Reset category when brand changes
            
            renderCategoryFilters(products);
            applyFilters();
        });
    });
}

function renderCategoryFilters(products) {
    const categoryContainer = document.getElementById('categoryFilters');
    if (!categoryContainer) return;
    
    // Always show predefined categories
    const categories = [
        "Tişört", "Sweatshirt", "Hoodie", "Eşofman", 
        "Şort", "Pantolon", "Ceket", "Ayakkabı", 
        "Aksesuar", "Diğer"
    ];
    
    let catHtml = `<button class="category-filter-btn ${currentCategory === 'all' ? 'active' : ''}" data-category="all">Tüm Kategoriler</button>`;
    categories.forEach(cat => {
        catHtml += `<button class="category-filter-btn ${currentCategory === cat ? 'active' : ''}" data-category="${cat}">${cat}</button>`;
    });
    
    categoryContainer.innerHTML = catHtml;
    
    // Add Category Click Listeners
    const catButtons = document.querySelectorAll('.category-filter-btn');
    catButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            catButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            currentCategory = this.getAttribute('data-category');
            applyFilters();
        });
    });
}

function applyFilters() {
    const products = getProducts();
    let filtered = products;
    
    if (currentBrand !== 'all') {
        filtered = filtered.filter(p => p.brand === currentBrand);
    }
    
    if (currentCategory !== 'all') {
        filtered = filtered.filter(p => (p.category || 'Diğer') === currentCategory);
    }
    
    renderProducts(filtered, 'dynamicProductsGrid');
}

// Initialize App
async function initApp() {
    await initData();
    
    // If we are on a catalog page (has dynamicProductsGrid)
    if (document.getElementById('dynamicProductsGrid')) {
        renderProducts(getProducts(), 'dynamicProductsGrid');
        setupFilters();
    }

    // If we are on the product detail page
    if (window.location.pathname.includes('product.html')) {
        const urlParams = new URLSearchParams(window.location.search);
        const productId = parseInt(urlParams.get('id'));
        if (productId) {
            const products = getProducts();
            const product = products.find(p => p.id === productId);
            if (product) {
                const mainImage = document.getElementById('mainProductImage');
                if (mainImage) mainImage.src = product.image;
                
                const title = document.querySelector('.product-title');
                if (title) title.textContent = product.name;

                const descEl = document.getElementById('dynamicProductDesc');
                if (descEl && product.description) {
                    descEl.textContent = product.description;
                }

                // Render Thumbnails
                const thumbnailList = document.getElementById('thumbnailList');
                if (thumbnailList) {
                    const images = product.images && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);
                    let thumbHtml = '';
                    images.forEach((imgUrl, index) => {
                        thumbHtml += `<img src="${imgUrl}" style="width: 100%; border-radius: 4px; cursor: pointer; border: ${index === 0 ? '2px solid var(--text-color)' : '2px solid transparent'};" class="thumb-img" data-index="${index}">`;
                    });
                    thumbnailList.innerHTML = thumbHtml;
                    
                    if(mainImage && images.length > 0) {
                         mainImage.src = images[0];
                    }

                    // Thumbnail click event
                    const thumbs = thumbnailList.querySelectorAll('.thumb-img');
                    thumbs.forEach(th => {
                        th.addEventListener('click', function() {
                            thumbs.forEach(t => t.style.border = '2px solid transparent');
                            this.style.border = '2px solid var(--text-color)';
                            mainImage.src = this.src;
                        });
                    });
                }

                // Render Sizes
                const sizesContainer = document.getElementById('dynamicSizes');
                if (sizesContainer) {
                    const sizes = product.sizes && product.sizes.length > 0 ? product.sizes : [];
                    if (sizes.length > 0) {
                        let sizeHtml = '';
                        sizes.forEach((s, index) => {
                            sizeHtml += `<button class="variant-btn ${index === 0 ? 'active' : ''}">${s}</button>`;
                        });
                        sizesContainer.innerHTML = sizeHtml;

                        // Size click logic
                        const sizeBtns = sizesContainer.querySelectorAll('.variant-btn');
                        sizeBtns.forEach(btn => {
                            btn.addEventListener('click', function() {
                                sizeBtns.forEach(b => b.classList.remove('active'));
                                this.classList.add('active');
                            });
                        });
                    } else {
                        sizesContainer.innerHTML = '<span style="font-size: 14px; color: #777;">Standart Beden</span>';
                    }
                }

                // WhatsApp Button Logic
                const waBtn = document.getElementById('whatsappBuyBtn');
                if (waBtn) {
                    waBtn.addEventListener('click', function() {
                        let selectedSize = 'Standart Beden';
                        if (sizesContainer) {
                            const activeSizeBtn = sizesContainer.querySelector('.variant-btn.active');
                            if (activeSizeBtn) {
                                selectedSize = activeSizeBtn.textContent;
                            } else if (sizesContainer.textContent.includes('Standart Beden')) {
                                selectedSize = 'Standart Beden';
                            }
                        }
                        
                        const productName = product.name;
                        const productUrl = window.location.href;
                        
                        const message = `Merhaba, bu ürünü almak istiyorum.\n\nÜrün: ${productName}\nBeden: ${selectedSize}\nLink: ${productUrl}`;
                        const encodedMessage = encodeURIComponent(message);
                        
                        // Default WhatsApp number
                        const whatsappNumber = "905356642824"; 
                        window.open(`https://wa.me/${whatsappNumber}?text=${encodedMessage}`, '_blank');
                    });
                }

                // Also update page title
                document.title = product.name + ' - B2GO';
            }
        }
    }

    
    // Admin Dashboard check
    if (window.location.pathname.includes('xdxdxd.html')) {
        if (sessionStorage.getItem('isAdminLoggedIn') !== 'true') {
            window.location.href = 'admin-login.html';
        } else {
            document.body.style.display = 'block';
            loadAdvancedAdminProducts();
        }
    }
}

// Existing UI Logic
    const announcementSlides = document.querySelectorAll('.announcement-slide');
    if(announcementSlides.length > 0) {
        let currentSlide = 0;
        function showNextSlide() {
            announcementSlides[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % announcementSlides.length;
            announcementSlides[currentSlide].classList.add('active');
        }
        setInterval(showNextSlide, 3000);
    }

    const mobileMenu = document.getElementById('mobileMenu');
    const navLinks = document.getElementById('navLinks');
    if (mobileMenu && navLinks) {
        // Create backdrop dynamically
        let backdrop = document.createElement('div');
        backdrop.className = 'menu-backdrop';
        document.body.appendChild(backdrop);

        mobileMenu.addEventListener('click', function() {
            navLinks.classList.add('active');
            backdrop.classList.add('active');
            document.body.style.overflow = 'hidden'; // prevent background scroll
        });

        backdrop.addEventListener('click', function() {
            navLinks.classList.remove('active');
            backdrop.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    const searchToggle = document.getElementById('searchToggle');
    const searchOverlay = document.getElementById('searchOverlay');
    const closeSearch = document.getElementById('closeSearch');
    if (searchToggle && searchOverlay && closeSearch) {
        searchToggle.addEventListener('click', function() {
            searchOverlay.classList.add('active');
        });
        closeSearch.addEventListener('click', function() {
            searchOverlay.classList.remove('active');
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                searchOverlay.classList.remove('active');
            }
        });
    }

    const header = document.querySelector('.header');
    if(header) {
        window.addEventListener('scroll', function() {
            if (window.pageYOffset > 100) {
                header.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
            } else {
                header.style.boxShadow = 'none';
            }
        });
    }

/* =========================================
   ADVANCED ADMIN DASHBOARD LOGIC
   ========================================= */

function logout() {
    sessionStorage.removeItem('isAdminLoggedIn');
    window.location.href = 'admin-login.html';
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function updateStats() {
    const products = getProducts();
    const totalProdEl = document.getElementById('stat-total-products');
    const totalBrandEl = document.getElementById('stat-total-brands');
    
    if (totalProdEl) {
        totalProdEl.textContent = products.length;
    }
    
    if (totalBrandEl) {
        const brands = [...new Set(products.map(p => p.brand))].filter(Boolean);
        totalBrandEl.textContent = brands.length;
    }
}

function loadAdvancedAdminProducts() {
    const products = getProducts();
    renderAdminTable(products);
    updateStats();
}

function renderAdminTable(products) {
    const tbody = document.getElementById('adminProductsTable');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">Hiç ürün bulunamadı.</td></tr>';
        return;
    }
    
    products.forEach(p => {
        tbody.innerHTML += `
            <tr>
                <td><img src="${p.image}" alt="${p.name}"></td>
                <td style="font-weight: 500;">${p.name}</td>
                <td><span class="product-brand" style="margin:0;">${p.brand}</span></td>
                <td><span class="product-category" style="font-size:12px; color:#666;">${p.category || 'Diğer'}</span></td>
                <td>
                    <button onclick="openProductModal(${p.id})" class="btn-edit">Düzenle</button>
                    <button onclick="deleteProduct(${p.id})" class="delete-btn">Sil</button>
                </td>
            </tr>
        `;
    });
}

function filterAdminProducts() {
    const input = document.getElementById('adminSearchInput').value.toLowerCase();
    const products = getProducts();
    
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(input) || 
        p.brand.toLowerCase().includes(input) ||
        (p.category && p.category.toLowerCase().includes(input))
    );
    
    renderAdminTable(filtered);
}

async function deleteProduct(id) {
    if(confirm('Bu ürünü silmek istediğinize emin misiniz?')) {
        try {
            const pwd = 'admin';

            const res = await fetch(`${API_BASE}/products/${id}`, {
                method: 'DELETE',
                headers: { 'x-admin-password': pwd }
            });
            if(res.ok) {
                await fetchProducts(); // Refresh cache
                loadAdvancedAdminProducts();
                document.getElementById('stat-last-action').textContent = 'Ürün Silindi';
            } else {
                alert('Silme başarısız: Yetkisiz erişim veya sunucu hatası.');
            }
        } catch(err) {
            console.error(err);
        }
    }
}

// Modal Logic
function openProductModal(id = null) {
    const modal = document.getElementById('productModal');
    const form = document.getElementById('productForm');
    const title = document.getElementById('modalTitle');
    
    if (!modal) return;
    
    form.reset();
    document.getElementById('imgPreview').style.display = 'none';
    document.getElementById('imgPlaceholderText').style.display = 'block';
    document.getElementById('prodId').value = '';
    
    if (id) {
        title.textContent = 'Ürünü Düzenle';
        const products = getProducts();
        const p = products.find(prod => prod.id === id);
        
        if (p) {
            document.getElementById('prodId').value = p.id;
            document.getElementById('prodName').value = p.name;
            document.getElementById('prodBrand').value = p.brand;
            document.getElementById('prodCategory').value = p.category || 'Diğer';
            
            const images = p.images && p.images.length > 0 ? p.images : (p.image ? [p.image] : []);
            document.getElementById('prodImage').value = images.join('\n');
            
            const sizes = p.sizes || [];
            document.querySelectorAll('input[name="prodSize"]').forEach(cb => {
                cb.checked = sizes.includes(cb.value);
            });
            previewImage();
        }
    } else {
        title.textContent = 'Yeni Ürün Ekle';
    }
    
    modal.classList.add('active');
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
}

function previewImage() {
    const textVal = document.getElementById('prodImage').value;
    const urls = textVal.split('\n').map(u => u.trim()).filter(Boolean);
    const img = document.getElementById('imgPreview');
    const placeholder = document.getElementById('imgPlaceholderText');
    
    if (urls.length > 0) {
        img.src = urls[0];
        img.style.display = 'block';
        placeholder.style.display = 'none';
    } else {
        img.style.display = 'none';
        placeholder.style.display = 'block';
    }
}

// Form Submission
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('productForm');
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const id = document.getElementById('prodId').value;
            
            const rawImages = document.getElementById('prodImage').value.split('\n').map(u => u.trim()).filter(Boolean);
            const sizes = Array.from(document.querySelectorAll('input[name="prodSize"]:checked')).map(cb => cb.value);

            const productData = {
                name: document.getElementById('prodName').value,
                brand: document.getElementById('prodBrand').value,
                category: document.getElementById('prodCategory').value,
                image: rawImages.length > 0 ? rawImages[0] : '', // Ana görsel uyumluluk için
                images: rawImages,
                sizes: sizes
            };
            
            const pwd = 'admin';

            let url = `${API_BASE}/products`;
            let method = 'POST';

            if (id) {
                url = `${API_BASE}/products/${id}`;
                method = 'PUT';
            }
            
            try {
                const res = await fetch(url, {
                    method: method,
                    headers: { 
                        'Content-Type': 'application/json',
                        'x-admin-password': pwd 
                    },
                    body: JSON.stringify(productData)
                });

                if(res.ok) {
                    showToast(id ? 'Ürün başarıyla güncellendi!' : 'Yeni ürün başarıyla eklendi!', 'success');
                    document.getElementById('stat-last-action').textContent = id ? 'Ürün Güncellendi' : 'Yeni Ürün Eklendi';
                    await fetchProducts(); // Refresh cache
                    closeProductModal();
                    loadAdvancedAdminProducts();
                } else {
                    alert('İşlem başarısız: Yetkisiz erişim veya sunucu hatası.');
                }
            } catch(err) {
                console.error(err);
                alert('Bağlantı hatası.');
            }
        });
    }
});


if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
