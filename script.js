document.addEventListener('DOMContentLoaded', function() {
            
    // --- App State (Global) ---
    let cart = [];
    let wishlist = [];

    // --- Prevent default on placeholder links ---
    document.querySelectorAll('a[href="#"]').forEach(link => {
        link.addEventListener('click', e => e.preventDefault());
    });

    // --- State Management ---
    
    // Fix #5: Validate LocalStorage on parse with try...catch
    const loadState = () => {
        try {
            cart = JSON.parse(localStorage.getItem('ris_cart') || '[]');
        } catch {
            cart = [];
            console.warn("Corrupted cart data in localStorage, resetting.");
        }
        try {
            wishlist = JSON.parse(localStorage.getItem('ris_wishlist') || '[]');
        } catch {
            wishlist = [];
            console.warn("Corrupted wishlist data in localStorage, resetting.");
        }
    };

    const saveState = () => {
        localStorage.setItem('ris_cart', JSON.stringify(cart));
        localStorage.setItem('ris_wishlist', JSON.stringify(wishlist));
    };

    // Initialize state on load
    loadState();

    // --- Helper Functions ---
    
    const parsePrice = (priceString) => {
        return Number(String(priceString).replace(/[^0-9.-]+/g,""));
    };

    const formatPrice = (priceNumber) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(priceNumber).replace('INR', '₹');
    };
    
    const showToast = (message, iconType = 'success') => {
        const toast = document.getElementById('toast-notification');
        if (!toast) return; // Guard
        
        const toastMessage = document.getElementById('toast-message');
        const toastIconSuccess = document.getElementById('toast-icon-success');
        const toastIconWishlist = document.getElementById('toast-icon-wishlist');
        
        if (window.toastTimeout) clearTimeout(window.toastTimeout);

        if (toastMessage) toastMessage.textContent = message;
        if (toastIconSuccess && toastIconWishlist) {
            if (iconType === 'success') {
                toastIconSuccess.classList.remove('hidden');
                toastIconWishlist.classList.add('hidden');
            } else if (iconType === 'wishlist') {
                toastIconSuccess.classList.add('hidden');
                toastIconWishlist.classList.remove('hidden');
            }
        }

        toast.classList.add('show'); 

        window.toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    };

    // Fix #4: Validate data from DOM
    const getProductData = (cardElement) => {
        if (!cardElement || !cardElement.dataset) {
            console.warn("Could not find product card element.");
            return null;
        }

        const product = {
            id: cardElement.dataset.id,
            name: cardElement.dataset.name,
            price: cardElement.dataset.price,
            imageUrl: cardElement.dataset.imageUrl,
            category: cardElement.dataset.category,
            description: cardElement.dataset.description,
        };
        
        // Validation
        if (!product.id || !product.name || !product.price || !product.imageUrl) {
            console.warn("Product card is missing required data-attributes.", cardElement);
            return null;
        }
        
        return product;
    };

    // --- Cart & Wishlist Logic ---

    const addItemToCart = (product) => {
        if (!product) return; // Guard
        const existingItem = cart.find(item => item.id === product.id);
        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({ ...product, quantity: 1 });
        }
        saveState();
        renderCart();
        showToast(`${product.name} added to cart`, 'success');
    };

    const addItemToWishlist = (product) => {
        if (!product) return; // Guard
        const existingItem = wishlist.find(item => item.id === product.id);
        if (!existingItem) {
            wishlist.push(product);
            saveState();
            renderWishlist();
            showToast(`${product.name} added to wishlist`, 'wishlist');
        } else {
            showToast(`${product.name} is already in your wishlist`, 'wishlist');
        }
    };
    
    const removeFromCart = (productId) => {
        cart = cart.filter(item => item.id !== productId);
        saveState();
        renderCart();
    };

    const increaseCartItemQuantity = (productId) => {
        const item = cart.find(item => item.id === productId);
        if (item) {
            item.quantity++;
            saveState();
            renderCart();
        }
    };

    const decreaseCartItemQuantity = (productId) => {
        const item = cart.find(item => item.id === productId);
        if (item) {
            item.quantity--;
            if (item.quantity <= 0) {
                removeFromCart(productId);
            } else {
                saveState();
                renderCart();
            }
        }
    };

    const removeFromWishlist = (productId) => {
        wishlist = wishlist.filter(item => item.id !== productId);
        saveState();
        renderWishlist();
    };

    // --- Render Functions ---

    const renderCart = () => {
        const cartEmptyState = document.getElementById('cart-empty-state');
        const cartItemsList = document.getElementById('cart-items-list');
        const cartFooter = document.getElementById('cart-footer');
        const cartSubtotal = document.getElementById('cart-subtotal');

        if (!cartEmptyState || !cartItemsList || !cartFooter || !cartSubtotal) return;

        if (cart.length === 0) {
            cartEmptyState.classList.remove('hidden');
            cartItemsList.classList.add('hidden');
            cartItemsList.innerHTML = '';
            cartFooter.classList.add('hidden');
        } else {
            cartEmptyState.classList.add('hidden');
            cartItemsList.classList.remove('hidden');
            cartFooter.classList.remove('hidden');
            
            const subtotal = cart.reduce((sum, item) => {
                return sum + (parsePrice(item.price) * (Number(item.quantity) || 1));
            }, 0);

            cartItemsList.innerHTML = cart.map(item => {
                const quantity = Number(item.quantity) || 1;
                const itemPrice = parsePrice(item.price) * quantity;
                
                return `
                    <li class="flex py-6">
                        <div class="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                            <img src="${item.imageUrl}" alt="${item.name}" class="h-full w-full object-cover object-center" 
                                 onerror="this.onerror=null;this.src='https://placehold.co/100x100/F7F5F2/1A1A1A?text=IMG';">
                        </div>
                        <div class="ml-4 flex flex-1 flex-col">
                            <div>
                                <div class="flex justify-between text-base font-medium text-royal-black">
                                    <h3 class="font-serif"><a href="#">${item.name}</a></h3>
                                    <p class="ml-4">${formatPrice(itemPrice)}</p>
                                </div>
                                <p class="mt-1 text-sm text-gray-600">${item.category}</p>
                            </div>
                            <div class="flex flex-1 items-end justify-between text-sm">
                                <div class="flex items-center border border-gray-200 rounded">
                                    <button type="button" class="decrease-cart-item-qty-btn w-7 h-7 flex items-center justify-center text-lg text-gray-600 hover:bg-gray-100" data-id="${item.id}" aria-label="Decrease quantity">-</button>
                                    <span class="w-8 text-center text-sm font-medium text-gray-800">${item.quantity}</span>
                                    <button type="button" class="increase-cart-item-qty-btn w-7 h-7 flex items-center justify-center text-lg text-gray-600 hover:bg-gray-100" data-id="${item.id}" aria-label="Increase quantity">+</button>
                                </div>
                                <div class="flex">
                                    <button type="button" class="remove-cart-item-btn font-medium text-royal-black hover:text-gray-700" data-id="${item.id}">Remove</button>
                                </div>
                            </div>
                        </div>
                    </li>
                `;
            }).join('');
            
            cartSubtotal.textContent = formatPrice(subtotal);
        }
    };

    const renderWishlist = () => {
        const wishlistEmptyState = document.getElementById('wishlist-empty-state');
        const wishlistItemsList = document.getElementById('wishlist-items-list');

        if (!wishlistEmptyState || !wishlistItemsList) return;

        if (wishlist.length === 0) {
            wishlistEmptyState.classList.remove('hidden');
            wishlistItemsList.classList.add('hidden');
            wishlistItemsList.innerHTML = '';
        } else {
            wishlistEmptyState.classList.add('hidden');
            wishlistItemsList.classList.remove('hidden');
            
            wishlistItemsList.innerHTML = wishlist.map(item => `
                    <li class="flex py-6">
                        <div class="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                            <img src="${item.imageUrl}" alt="${item.name}" class="h-full w-full object-cover object-center"
                                 onerror="this.onerror=null;this.src='https://placehold.co/100x100/F7F5F2/1A1A1A?text=IMG';">
                        </div>
                        <div class="ml-4 flex flex-1 flex-col">
                            <div>
                                <div class="flex justify-between text-base font-medium text-royal-black">
                                    <h3 class="font-serif"><a href="#">${item.name}</a></h3>
                                    <p class="ml-4">${item.price}</p>
                                </div>
                                <p class="mt-1 text-sm text-gray-600">${item.category}</p>
                            </div>
                            <div class="flex flex-1 items-end justify-between text-sm">
                                <button type="button" class="add-to-cart-from-wishlist-btn font-medium text-royal-black hover:text-gray-700" data-id="${item.id}">Move to Cart</button>
                                <div class="flex">
                                    <button type="button" class="remove-wishlist-item-btn font-medium text-royal-black hover:text-gray-700" data-id="${item.id}">Remove</button>
                                </div>
                            </div>
                        </div>
                    </li>
                `).join('');
        }
    };

    // --- Page Initialization ---
    
    // Menu
    const menuBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('mobile-menu-close-btn');
    const menu = document.getElementById('mobile-menu');
    const menuLinks = document.querySelectorAll('.mobile-menu-link');

    // Fix #3: Add guards
    if (menuBtn && closeBtn && menu && menuLinks.length > 0) {
        menuBtn.addEventListener('click', () => menu.classList.remove('hidden'));
        closeBtn.addEventListener('click', () => menu.classList.add('hidden'));
        menuLinks.forEach(link => {
            link.addEventListener('click', () => menu.classList.add('hidden'));
        });
    }

    // --- Scroll Logic ---
    const mainHeader = document.getElementById('main-header');
    const heroTitle = document.getElementById('hero-title-text');
    const backTopBtn = document.getElementById('backTop');

    const handleScroll = () => {
        const scrollY = window.scrollY;

        // Header visibility (Fix #3: Add guards)
        if (mainHeader) {
            if (scrollY > 50) {
                mainHeader.classList.remove('-translate-y-full', 'opacity-0');
                if (heroTitle) heroTitle.classList.add('opacity-0');
            } else {
                mainHeader.classList.add('-translate-y-full', 'opacity-0');
                if (heroTitle) heroTitle.classList.remove('opacity-0');
            }
        }

        // Back to Top button visibility (Fix #3: Add guard)
        if (backTopBtn) {
            if (scrollY > 300) {
                backTopBtn.classList.add('show');
            } else {
                backTopBtn.classList.remove('show');
            }
        }
    };

    // Throttled Scroll Listener
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                handleScroll();
                ticking = false;
            });
            ticking = true;
        }
    });

    // --- Modal Logic ---

    // Fix #10: Abstracted Modal Function
    const initializeModal = (options) => {
        const { modal, panel, openBtns, closeBtn, backdrop, onClose } = options;
        if (!modal || !panel || !closeBtn || !backdrop) return;

        const open = (e) => {
            if (e) e.preventDefault();
            modal.classList.remove('hidden');
            setTimeout(() => {
                if (panel.classList.contains('translate-x-full')) {
                    panel.classList.remove('translate-x-full'); // Slide-in
                } else {
                    panel.classList.remove('opacity-0', 'scale-95'); // Quick-view fade-in
                }
            }, 20);
        };

        const close = () => {
            if (panel.classList.contains('transition-transform')) {
                panel.classList.add('translate-x-full'); // Slide-out
                setTimeout(() => {
                    modal.classList.add('hidden');
                    if (onClose) onClose();
                }, 500);
            } else {
                panel.classList.add('opacity-0', 'scale-95'); // Quick-view fade-out
                setTimeout(() => {
                    modal.classList.add('hidden');
                    if (onClose) onClose();
                }, 300);
            }
        };

        if (openBtns && openBtns.length > 0) {
            openBtns.forEach(btn => {
                if (btn) btn.addEventListener('click', open); // Guard for each button
            });
        }
        
        closeBtn.addEventListener('click', close);
        backdrop.addEventListener('click', close);

        return { open, close }; // Return controls for manual use
    };

    // Wishlist Modal (Fix #10)
    const wishlistModal = initializeModal({
        modal: document.getElementById('wishlist-modal'),
        panel: document.getElementById('wishlist-panel'),
        openBtns: [
            document.getElementById('wishlist-btn-desktop'),
            document.getElementById('wishlist-btn-mobile')
        ],
        closeBtn: document.getElementById('close-wishlist-modal'),
        backdrop: document.getElementById('wishlist-backdrop')
    });

    // Cart Modal (Fix #10)
    const cartModal = initializeModal({
        modal: document.getElementById('cart-modal'),
        panel: document.getElementById('cart-panel'),
        openBtns: [
            document.getElementById('cart-btn-desktop'),
            document.getElementById('cart-btn-mobile')
        ],
        closeBtn: document.getElementById('close-cart-modal'),
        backdrop: document.getElementById('cart-backdrop')
    });

    // Quick View Modal (Fix #1, #10)
    const quickViewModalCtl = initializeModal({
        modal: document.getElementById('quick-view-modal'),
        panel: document.getElementById('quick-view-panel'),
        openBtns: [], // No standard open buttons, opened manually
        closeBtn: document.getElementById('close-quick-view-modal'),
        backdrop: document.getElementById('quick-view-backdrop'),
        onClose: () => {
            currentQuickViewProduct = null; // Fix: Clear reference to prevent memory leak
        }
    });
    
    // --- Manual Modal Controls & Event Listeners ---
    
    let currentQuickViewProduct = null;
    
    const openQuickView = (product) => {
        if (!product || !quickViewModalCtl) return; // Guard
        
        currentQuickViewProduct = product;
        const quickViewImageUrl = product.imageUrl.replace('400x500', '800x1000');
        
        // Guarded element checks
        const imgEl = document.getElementById('quick-view-image');
        const nameEl = document.getElementById('quick-view-name');
        const priceEl = document.getElementById('quick-view-price');
        const descEl = document.getElementById('quick-view-description');

        if (imgEl) {
            imgEl.src = quickViewImageUrl;
            imgEl.alt = product.name;
            imgEl.onerror = function() {
                this.onerror=null;
                this.src='https://placehold.co/800x1000/F7F5F2/1A1A1A?text=Product+Not+Found';
            };
        }
        if (nameEl) nameEl.textContent = product.name;
        if (priceEl) priceEl.textContent = product.price;
        if (descEl) descEl.textContent = product.description;

        quickViewModalCtl.open(); // Manually open the modal
    };
    
    // Cart "Continue Shopping" buttons (Fix #3: Guarded)
    const cartContinueShopping = document.getElementById('cart-continue-shopping');
    const cartContinueShoppingFooter = document.getElementById('cart-continue-shopping-footer');

    if (cartContinueShopping && cartModal) {
        cartContinueShopping.addEventListener('click', () => cartModal.close());
    }
    if (cartContinueShoppingFooter && cartModal) {
        cartContinueShoppingFooter.addEventListener('click', (e) => {
            e.preventDefault();
            cartModal.close();
        });
    }
    
    // --- Event Delegation for Product Cards ---
    const productGrid = document.getElementById('collection-product-grid');
    if (productGrid) {
        productGrid.addEventListener('click', (e) => {
            const productCard = e.target.closest('.product-card');
            if (!productCard) return;

            // Fix #4: Check if product data is valid before proceeding
            const product = getProductData(productCard);
            if (!product) return; // Stop if data is invalid

            if (e.target.closest('.quick-view-btn')) {
                e.preventDefault(); e.stopPropagation();
                openQuickView(product);
            } else if (e.target.closest('.add-to-cart-btn')) {
                e.preventDefault(); e.stopPropagation();
                addItemToCart(product);
            } else if (e.target.closest('.add-to-wishlist-btn')) {
                e.preventDefault(); e.stopPropagation();
                addItemToWishlist(product);
            }
        });
    }

    // Quick View Modal Button Listeners (Fix #1, #3)
    const quickViewAddToCartBtn = document.getElementById('quick-view-add-to-cart');
    const quickViewAddToWishlistBtn = document.getElementById('quick-view-add-to-wishlist');

    if (quickViewAddToCartBtn && quickViewModalCtl) {
        quickViewAddToCartBtn.addEventListener('click', () => {
            if (currentQuickViewProduct) {
                addItemToCart(currentQuickViewProduct);
                quickViewModalCtl.close();
            }
        });
    }
    
    if (quickViewAddToWishlistBtn && quickViewModalCtl) {
        quickViewAddToWishlistBtn.addEventListener('click', () => {
            if (currentQuickViewProduct) {
                addItemToWishlist(currentQuickViewProduct);
                quickViewModalCtl.close();
            }
        });
    }

    // Cart & Wishlist dynamic button Listeners (Fix #3: Guarded)
    const cartItemsList = document.getElementById('cart-items-list');
    const wishlistItemsList = document.getElementById('wishlist-items-list');

    if (cartItemsList) {
        cartItemsList.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-cart-item-btn');
            const increaseBtn = e.target.closest('.increase-cart-item-qty-btn');
            const decreaseBtn = e.target.closest('.decrease-cart-item-qty-btn');

            if (removeBtn) {
                e.preventDefault();
                removeFromCart(removeBtn.dataset.id);
            }
            if (increaseBtn) {
                e.preventDefault();
                increaseCartItemQuantity(increaseBtn.dataset.id);
            }
            if (decreaseBtn) {
                e.preventDefault();
                decreaseCartItemQuantity(decreaseBtn.dataset.id);
            }
        });
    }
    
    if (wishlistItemsList) {
        wishlistItemsList.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-wishlist-item-btn');
            const moveToCartBtn = e.target.closest('.add-to-cart-from-wishlist-btn');

            if (removeBtn) {
                e.preventDefault();
                removeFromWishlist(removeBtn.dataset.id);
            }
            
            if (moveToCartBtn) {
                e.preventDefault();
                const productId = moveToCartBtn.dataset.id;
                const productToMove = wishlist.find(item => item.id === productId);
                
                if (productToMove) {
                    addItemToCart(productToMove);
                    removeFromWishlist(productId);
                }
            }
        });
    }
    
    // --- Intersection Observer for Animations ---
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                    observer.unobserve(entry.target); // Animate only once
                }
            });
        }, {
            threshold: 0.1 // Trigger when 10% of the element is visible
        });

        document.querySelectorAll('.fade').forEach(el => {
            observer.observe(el);
        });
    } else {
        // Fallback for older browsers
        document.querySelectorAll('.fade').forEach(el => {
            el.classList.add('fade-in');
        });
    }

    // --- Back to Top Button Logic (Fix #3: Guarded) ---
    if (backTopBtn) {
        backTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // --- Collection Navigation Logic (Fix #3: Guarded) ---
    const initializeCollectionNavigation = () => {
        const collectionCards = document.querySelectorAll('.collection-card');
        const productGrid = document.getElementById('collection-product-grid');
        const productCards = document.querySelectorAll('.product-card');
        const productCardsArray = Array.from(productCards); // For stable default sort
        const collectionCardGrid = document.getElementById('collection-card-grid');
        const backButton = document.getElementById('back-to-collections-btn');
        const collectionTitle = document.getElementById('collection-title');
        const productViewControls = document.getElementById('product-view-controls');
        const searchInput = document.getElementById('product-search-input');
        const sortSelect = document.getElementById('product-sort-select');
        let currentCollectionFilter = '';

        // Guard against missing elements
        if (!productGrid || !collectionCardGrid || !backButton || !collectionTitle || collectionCards.length === 0 || !productViewControls || !searchInput || !sortSelect) {
            console.warn("Collection navigation, search or sort elements are missing.");
            return;
        }

        // Function to filter, search, and sort products
        const updateProductView = () => {
            const searchTerm = searchInput.value.toLowerCase().trim();
            const sortValue = sortSelect.value;

            // Step 1: Filter products by collection and search term
            const visibleProducts = productCardsArray.filter(card => {
                const isVisibleByCollection = card.dataset.collection === currentCollectionFilter;
                if (!isVisibleByCollection) return false;

                if (searchTerm === '') return true;

                const productName = (card.dataset.name || '').toLowerCase();
                const productCategory = (card.dataset.category || '').toLowerCase();
                return productName.includes(searchTerm) || productCategory.includes(searchTerm);
            });

            // Step 2: Sort the filtered products
            visibleProducts.sort((a, b) => {
                if (sortValue === 'default') {
                    return productCardsArray.indexOf(a) - productCardsArray.indexOf(b);
                }
                
                const nameA = (a.dataset.name || '').toLowerCase();
                const nameB = (b.dataset.name || '').toLowerCase();
                const priceA = parsePrice(a.dataset.price || '0');
                const priceB = parsePrice(b.dataset.price || '0');

                switch (sortValue) {
                    case 'name-asc':
                        return nameA.localeCompare(nameB);
                    case 'name-desc':
                        return nameB.localeCompare(nameA);
                    case 'price-asc':
                        return priceA - priceB;
                    case 'price-desc':
                        return priceB - priceA;
                    default:
                        return 0;
                }
            });

            // Step 3: Update the DOM
            productGrid.innerHTML = ''; // Clear the grid
            if (visibleProducts.length > 0) {
                visibleProducts.forEach(card => {
                    productGrid.appendChild(card);
                });
            } else {
                productGrid.innerHTML = `<p class="col-span-full text-center text-gray-600 font-sans py-12">No products found matching your criteria.</p>`;
            }
        };

        // Add click listener to each collection card
        collectionCards.forEach(card => {
            card.addEventListener('click', () => {
                currentCollectionFilter = card.dataset.collectionFilter;
                
                // Update the view
                updateProductView();
                
                // Hide collection cards & title
                collectionCardGrid.classList.add('hidden');
                collectionTitle.classList.add('hidden');
                
                // Show product grid and controls
                productGrid.classList.remove('hidden');
                productViewControls.classList.remove('hidden');
            });
        });

        // Add click listener to the back button
        backButton.addEventListener('click', () => {
            // Hide product grid and controls
            productGrid.classList.add('hidden');
            productViewControls.classList.add('hidden');

            // Show collection cards & title
            collectionCardGrid.classList.remove('hidden');
            collectionTitle.classList.remove('hidden');
            
            // Reset search and sort
            searchInput.value = '';
            sortSelect.value = 'default';
            currentCollectionFilter = '';
        });

        // Add listeners to controls
        searchInput.addEventListener('input', updateProductView);
        sortSelect.addEventListener('change', updateProductView);
    };


    // --- Initial Renders & Inits ---
    renderCart();
    renderWishlist();
    initializeCollectionNavigation(); // Initialize the new collection logic

    // --- Background Music Logic ---
    const music = document.getElementById('background-music');
    const musicToggleBtn = document.getElementById('music-toggle-btn');
    const musicOnIcon = document.getElementById('music-on-icon');
    const musicOffIcon = document.getElementById('music-off-icon');

    if (music && musicToggleBtn && musicOnIcon && musicOffIcon) {
        // Attempt to play music, browsers might block this until user interaction
        const playPromise = music.play();

        if (playPromise !== undefined) {
            playPromise.then(_ => {
                // Autoplay started!
                musicToggleBtn.classList.remove('hidden');
            }).catch(error => {
                // Autoplay was prevented.
                console.log("Music autoplay was prevented by the browser. Waiting for user interaction.");
                // We can add a one-time listener to start on first click
                const startMusicOnInteraction = () => {
                    music.play();
                    musicToggleBtn.classList.remove('hidden');
                    document.body.removeEventListener('click', startMusicOnInteraction);
                    document.body.removeEventListener('keydown', startMusicOnInteraction);
                };
                document.body.addEventListener('click', startMusicOnInteraction);
                document.body.addEventListener('keydown', startMusicOnInteraction);
            });
        }

        musicToggleBtn.addEventListener('click', () => {
            if (music.muted) {
                music.muted = false;
                musicOnIcon.classList.remove('hidden');
                musicOffIcon.classList.add('hidden');
            } else {
                music.muted = true;
                musicOnIcon.classList.add('hidden');
                musicOffIcon.classList.remove('hidden');
            }
        });
    }
});