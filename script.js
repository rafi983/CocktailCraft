// Global variables
let drinkGroup = [];
const MAX_DRINKS = 7;

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const drinksContainer = document.getElementById('drinksContainer');
const groupContainer = document.getElementById('groupContainer');
const drinkCount = document.getElementById('drinkCount');
const loadingSpinner = document.getElementById('loadingSpinner');
const notFoundMessage = document.getElementById('notFoundMessage');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadDefaultDrinks();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Auto-reload when search is cleared
    searchInput.addEventListener('input', (e) => {
        if (e.target.value.trim() === '') {
            loadDefaultDrinks();
        }
    });
}

// Load default drinks on page load (Requirement 1)
async function loadDefaultDrinks() {
    showLoading();
    hideNotFound(); // Hide not found message when loading defaults
    try {
        // Search for 'a' to get more variety of drinks (25 drinks)
        const response = await fetch('https://www.thecocktaildb.com/api/json/v1/1/search.php?s=a');
        const data = await response.json();
        
        if (data.drinks) {
            displayDrinks(data.drinks);
        } else {
            showNotFound();
        }
    } catch (error) {
        console.error('Error loading default drinks:', error);
        showNotFound();
    }
    hideLoading();
}

// Handle search functionality (Requirement 2)
async function handleSearch() {
    const searchTerm = searchInput.value.trim();
    
    if (!searchTerm) {
        loadDefaultDrinks();
        return;
    }
    
    showLoading();
    try {
        const response = await fetch(`https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${searchTerm}`);
        const data = await response.json();
        
        if (data.drinks) {
            displayDrinks(data.drinks);
            hideNotFound();
        } else {
            showNotFound();
            drinksContainer.innerHTML = '';
        }
    } catch (error) {
        console.error('Error searching drinks:', error);
        showNotFound();
    }
    hideLoading();
}

// Display drinks in cards (Requirement 3)
function displayDrinks(drinks) {
    drinksContainer.innerHTML = '';
    
    drinks.forEach(drink => {
        const instructions = drink.strInstructions || 'No instructions available';
        const shortInstructions = instructions.length > 15 
            ? instructions.substring(0, 15) + '...' 
            : instructions;
        
        const isAdded = drinkGroup.find(d => d.id === drink.idDrink);
        const buttonClass = isAdded ? 'btn-added' : 'btn-add-group';
        const buttonText = isAdded ? '<i class="fas fa-check-circle me-1"></i>Added to Cart' : '<i class="fas fa-plus-circle me-1"></i>Add to Cart';
        const buttonDisabled = isAdded ? 'disabled' : '';
        
        const drinkCard = `
            <div class="col-md-6 col-xl-4">
                <div class="drink-card">
                    <div class="drink-image-container">
                        <img src="${drink.strDrinkThumb}" alt="${drink.strDrink}" class="drink-image">
                        <span class="drink-category-badge">
                            <i class="fas fa-tag me-1"></i>${drink.strCategory || 'Unknown'}
                        </span>
                    </div>
                    <div class="drink-body">
                        <h3 class="drink-name">${drink.strDrink}</h3>
                        <p class="drink-instructions">${shortInstructions}</p>
                        <div class="drink-actions">
                            <button class="btn ${buttonClass}" id="btn-${drink.idDrink}" onclick="addToGroup('${drink.idDrink}', '${escapeQuotes(drink.strDrink)}', '${drink.strDrinkThumb}')" ${buttonDisabled}>
                                ${buttonText}
                            </button>
                            <button class="btn btn-details" onclick="showDetails('${drink.idDrink}')">
                                <i class="fas fa-info-circle me-1"></i>Details
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        drinksContainer.innerHTML += drinkCard;
    });
}

// Escape quotes for HTML attributes
function escapeQuotes(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// Add drink to group (Requirement 5 & 6)
function addToGroup(drinkId, drinkName, drinkImage) {
    // Check if already at max capacity (Requirement 6)
    if (drinkGroup.length >= MAX_DRINKS) {
        showAlert('Maximum Limit Reached!', 'You cannot add more than 7 drinks to your group.', 'warning');
        return;
    }
    
    // Check if drink already exists in group
    if (drinkGroup.find(d => d.id === drinkId)) {
        showAlert('Already Added!', 'This drink is already in your group.', 'info');
        return;
    }
    
    // Add to group
    drinkGroup.push({ id: drinkId, name: drinkName, image: drinkImage });
    
    // Update button state
    const btn = document.getElementById(`btn-${drinkId}`);
    if (btn) {
        btn.classList.remove('btn-add-group');
        btn.classList.add('btn-added');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-check-circle me-1"></i>Added to Cart';
    }
    
    updateGroupDisplay();
    
    // Show success message
    showAlert('Success!', `${drinkName} has been added to your cart!`, 'success');
}

// Update group display (Requirement 4 & 5)
function updateGroupDisplay() {
    // Update counter
    drinkCount.textContent = drinkGroup.length;
    
    // Update group container
    if (drinkGroup.length === 0) {
        groupContainer.innerHTML = `
            <div class="empty-state text-center py-5">
                <i class="fas fa-wine-glass-alt empty-icon mb-3"></i>
                <p class="text-muted">No drinks added yet</p>
                <small class="text-muted">Click "Add to Cart" to start</small>
            </div>
        `;
    } else {
        groupContainer.innerHTML = drinkGroup.map((drink, index) => `
            <div class="group-item">
                <div class="group-item-number">${index + 1}</div>
                <img src="${drink.image}" alt="${drink.name}" class="group-item-image">
                <div class="group-item-info">
                    <div class="group-item-name">${drink.name}</div>
                </div>
                <button class="btn-delete" onclick="removeFromGroup('${drink.id}')" title="Remove">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `).join('');
    }
}

// Remove drink from group
function removeFromGroup(drinkId) {
    const drinkIndex = drinkGroup.findIndex(d => d.id === drinkId);
    if (drinkIndex > -1) {
        const drinkName = drinkGroup[drinkIndex].name;
        drinkGroup.splice(drinkIndex, 1);
        
        // Re-enable the button
        const btn = document.getElementById(`btn-${drinkId}`);
        if (btn) {
            btn.classList.remove('btn-added');
            btn.classList.add('btn-add-group');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-plus-circle me-1"></i>Add to Cart';
        }
        
        updateGroupDisplay();
        showAlert('Removed!', `${drinkName} has been removed from your cart.`, 'info');
    }
}

// Show drink details in modal (Requirement 7)
async function showDetails(drinkId) {
    try {
        const response = await fetch(`https://www.thecocktaildb.com/api/json/v1/1/lookup.php?i=${drinkId}`);
        const data = await response.json();
        
        if (data.drinks && data.drinks.length > 0) {
            const drink = data.drinks[0];
            displayDrinkDetails(drink);
            
            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('detailsModal'));
            modal.show();
        }
    } catch (error) {
        console.error('Error fetching drink details:', error);
        showAlert('Error', 'Unable to load drink details. Please try again.', 'danger');
    }
}

// Display drink details in modal (At least 5 information)
function displayDrinkDetails(drink) {
    // Get ingredients
    const ingredients = [];
    for (let i = 1; i <= 15; i++) {
        const ingredient = drink[`strIngredient${i}`];
        const measure = drink[`strMeasure${i}`];
        if (ingredient) {
            ingredients.push(`${measure ? measure : ''} ${ingredient}`.trim());
        }
    }
    
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div class="row">
            <div class="col-md-5">
                <img src="${drink.strDrinkThumb}" alt="${drink.strDrink}" class="detail-image">
            </div>
            <div class="col-md-7">
                <h2 class="mb-4">${drink.strDrink}</h2>
                
                <!-- Information 1: Category -->
                <div class="detail-info-group">
                    <div class="detail-label">
                        <i class="fas fa-tag"></i>
                        Category
                    </div>
                    <div class="detail-value">${drink.strCategory || 'N/A'}</div>
                </div>
                
                <!-- Information 2: Alcoholic/Non-Alcoholic -->
                <div class="detail-info-group">
                    <div class="detail-label">
                        <i class="fas fa-wine-bottle"></i>
                        Type
                    </div>
                    <div class="detail-value">${drink.strAlcoholic || 'N/A'}</div>
                </div>
                
                <!-- Information 3: Glass Type -->
                <div class="detail-info-group">
                    <div class="detail-label">
                        <i class="fas fa-glass-martini"></i>
                        Glass Type
                    </div>
                    <div class="detail-value">${drink.strGlass || 'N/A'}</div>
                </div>
                
                <!-- Information 4: Ingredients -->
                <div class="detail-info-group">
                    <div class="detail-label">
                        <i class="fas fa-list"></i>
                        Ingredients
                    </div>
                    <ul class="ingredients-list">
                        ${ingredients.map(ing => `
                            <li class="ingredient-item">
                                <i class="fas fa-check"></i>
                                ${ing}
                            </li>
                        `).join('')}
                    </ul>
                </div>
                
                <!-- Information 5: Instructions -->
                <div class="detail-info-group">
                    <div class="detail-label">
                        <i class="fas fa-book"></i>
                        Instructions
                    </div>
                    <div class="detail-value">${drink.strInstructions || 'N/A'}</div>
                </div>
            </div>
        </div>
    `;
}

// Show custom alert
function showAlert(title, message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px; box-shadow: 0 4px 15px rgba(0,0,0,0.2);';
    alertDiv.innerHTML = `
        <strong>${title}</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Loading state functions
function showLoading() {
    loadingSpinner.style.display = 'block';
    drinksContainer.style.display = 'none';
}

function hideLoading() {
    loadingSpinner.style.display = 'none';
    drinksContainer.style.display = 'flex';
}

function showNotFound() {
    notFoundMessage.style.display = 'block';
}

function hideNotFound() {
    notFoundMessage.style.display = 'none';
}
