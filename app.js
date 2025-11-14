// Utility Functions
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// Storage Keys
const STORAGE_KEYS = {
    USER_DATA: 'nutrivida_user_data',
    MEALS: 'nutrivida_meals',
    DAILY_GOAL: 'nutrivida_daily_goal',
    START_DATE: 'nutrivida_start_date'
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initIMCCalculator();
    initCaloriesCalculator();
    initMealTracker();
    loadUserData();
    updateDaysActive();
});

// Navigation
function initNavigation() {
    // Desktop navigation
    const navLinks = $$('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('href');
            
            // Update active state
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Smooth scroll
            document.querySelector(target).scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Mobile menu
    const mobileMenuBtn = $('#mobileMenuBtn');
    const mobileMenu = $('#mobileMenu');
    const mobileNavLinks = $$('.mobile-nav-link');

    mobileMenuBtn?.addEventListener('click', () => {
        mobileMenu.classList.toggle('active');
    });

    mobileNavLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('href');
            mobileMenu.classList.remove('active');
            document.querySelector(target).scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Close mobile menu on outside click
    document.addEventListener('click', (e) => {
        if (!mobileMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
            mobileMenu.classList.remove('active');
        }
    });
}

// IMC Calculator
function initIMCCalculator() {
    const form = $('#imcForm');
    const result = $('#imcResult');
    const imcValue = $('#imcValue');
    const imcClassification = $('#imcClassification');
    const imcDescription = $('#imcDescription');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const peso = parseFloat($('#peso').value);
        const altura = parseFloat($('#altura').value) / 100; // Convert cm to m
        
        if (peso && altura) {
            const imc = (peso / (altura * altura)).toFixed(1);
            const classification = getIMCClassification(imc);
            
            imcValue.textContent = imc;
            imcClassification.textContent = classification.name;
            imcClassification.className = `result-classification ${classification.class}`;
            imcDescription.textContent = classification.description;
            
            result.classList.remove('hidden');
            
            // Save to user data
            saveUserData({ imc, peso, altura: altura * 100 });
            updateHeroStats();
        }
    });
}

function getIMCClassification(imc) {
    if (imc < 18.5) {
        return {
            name: 'Abaixo do Peso',
            class: 'imc-baixo',
            description: 'Você está abaixo do peso ideal. Consulte um nutricionista para ganhar peso de forma saudável.'
        };
    } else if (imc < 25) {
        return {
            name: 'Peso Normal',
            class: 'imc-normal',
            description: 'Parabéns! Você está no peso ideal. Continue mantendo hábitos saudáveis.'
        };
    } else if (imc < 30) {
        return {
            name: 'Sobrepeso',
            class: 'imc-sobrepeso',
            description: 'Você está com sobrepeso. Pequenas mudanças na alimentação e exercícios podem ajudar.'
        };
    } else {
        return {
            name: 'Obesidade',
            class: 'imc-obesidade',
            description: 'Você está com obesidade. É importante buscar orientação profissional para emagrecer com saúde.'
        };
    }
}

// Calories Calculator
function initCaloriesCalculator() {
    const form = $('#caloriasForm');
    const result = $('#caloriasResult');
    const tmbValue = $('#tmbValue');
    const caloriasDiarias = $('#caloriasDiarias');
    const caloriasDescription = $('#caloriasDescription');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const idade = parseInt($('#idade').value);
        const sexo = $('#sexo').value;
        const peso = parseFloat($('#pesoCaloria').value);
        const altura = parseFloat($('#alturaCaloria').value);
        const atividade = parseFloat($('#atividade').value);
        const objetivo = $('#objetivo').value;
        
        if (idade && sexo && peso && altura && atividade && objetivo) {
            // Calculate TMB using Mifflin-St Jeor Equation
            let tmb;
            if (sexo === 'masculino') {
                tmb = (10 * peso) + (6.25 * altura) - (5 * idade) + 5;
            } else {
                tmb = (10 * peso) + (6.25 * altura) - (5 * idade) - 161;
            }
            
            // Calculate daily calories based on activity level
            let dailyCalories = tmb * atividade;
            
            // Adjust based on goal
            if (objetivo === 'perder') {
                dailyCalories -= 500;
            } else if (objetivo === 'ganhar') {
                dailyCalories += 500;
            }
            
            tmbValue.textContent = Math.round(tmb);
            caloriasDiarias.textContent = Math.round(dailyCalories);
            
            const descriptions = {
                'perder': 'Para perder peso de forma saudável (aproximadamente 0,5kg por semana), consuma esta quantidade de calorias diariamente.',
                'manter': 'Para manter seu peso atual, consuma esta quantidade de calorias diariamente.',
                'ganhar': 'Para ganhar peso de forma saudável (aproximadamente 0,5kg por semana), consuma esta quantidade de calorias diariamente.'
            };
            
            caloriasDescription.textContent = descriptions[objetivo];
            result.classList.remove('hidden');
            
            // Save daily goal
            localStorage.setItem(STORAGE_KEYS.DAILY_GOAL, Math.round(dailyCalories));
            
            // Save to user data
            saveUserData({ 
                dailyCalories: Math.round(dailyCalories),
                tmb: Math.round(tmb),
                idade,
                sexo,
                objetivo
            });
            
            updateHeroStats();
            updateTrackerGoal();
        }
    });
}

// Meal Tracker
function initMealTracker() {
    const form = $('#refeicaoForm');
    const listaRefeicoes = $('#listaRefeicoes');
    const limparBtn = $('#limparRefeicoes');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const nome = $('#nomeRefeicao').value;
        const calorias = parseInt($('#caloriasRefeicao').value);
        
        if (nome && calorias) {
            addMeal(nome, calorias);
            form.reset();
        }
    });

    limparBtn?.addEventListener('click', () => {
        if (confirm('Tem certeza que deseja limpar todas as refeições de hoje?')) {
            clearMeals();
        }
    });

    loadMeals();
}

function addMeal(nome, calorias) {
    const meals = getMeals();
    const meal = {
        id: Date.now(),
        nome,
        calorias,
        timestamp: new Date().toISOString()
    };
    
    meals.push(meal);
    saveMeals(meals);
    renderMeals();
    updateTrackerSummary();
}

function deleteMeal(id) {
    const meals = getMeals();
    const filtered = meals.filter(meal => meal.id !== id);
    saveMeals(filtered);
    renderMeals();
    updateTrackerSummary();
}

function clearMeals() {
    saveMeals([]);
    renderMeals();
    updateTrackerSummary();
}

function getMeals() {
    const today = new Date().toDateString();
    const stored = localStorage.getItem(STORAGE_KEYS.MEALS);
    
    if (!stored) return [];
    
    const allMeals = JSON.parse(stored);
    
    // Filter meals from today only
    return allMeals.filter(meal => {
        const mealDate = new Date(meal.timestamp).toDateString();
        return mealDate === today;
    });
}

function saveMeals(meals) {
    localStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(meals));
}

function renderMeals() {
    const listaRefeicoes = $('#listaRefeicoes');
    const limparBtn = $('#limparRefeicoes');
    const meals = getMeals();
    
    if (meals.length === 0) {
        listaRefeicoes.innerHTML = '<p class="empty-state">Nenhuma refeição registrada hoje. Adicione sua primeira refeição!</p>';
        limparBtn.style.display = 'none';
    } else {
        listaRefeicoes.innerHTML = meals.map(meal => `
            <div class="meal-item">
                <div class="meal-info">
                    <div class="meal-name">${meal.nome}</div>
                    <div class="meal-calories">${meal.calorias} kcal</div>
                </div>
                <button class="meal-delete" onclick="deleteMeal(${meal.id})">Remover</button>
            </div>
        `).join('');
        limparBtn.style.display = 'block';
    }
}

function loadMeals() {
    renderMeals();
    updateTrackerSummary();
}

function updateTrackerSummary() {
    const meals = getMeals();
    const totalConsumed = meals.reduce((sum, meal) => sum + meal.calorias, 0);
    const dailyGoal = parseInt(localStorage.getItem(STORAGE_KEYS.DAILY_GOAL)) || 2000;
    const remaining = dailyGoal - totalConsumed;
    const percentage = Math.min((totalConsumed / dailyGoal) * 100, 100);
    
    $('#metaCalorias').textContent = `${dailyGoal} kcal`;
    $('#consumidoCalorias').textContent = `${totalConsumed} kcal`;
    $('#restanteCalorias').textContent = `${remaining} kcal`;
    $('#progressFill').style.width = `${percentage}%`;
    $('#progressText').textContent = `${Math.round(percentage)}%`;
    
    // Change color based on progress
    const progressFill = $('#progressFill');
    if (percentage > 100) {
        progressFill.style.background = 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)';
    } else if (percentage > 80) {
        progressFill.style.background = 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)';
    } else {
        progressFill.style.background = 'linear-gradient(90deg, #10b981 0%, #3b82f6 100%)';
    }
}

function updateTrackerGoal() {
    updateTrackerSummary();
}

// User Data Management
function saveUserData(data) {
    const existing = getUserData();
    const updated = { ...existing, ...data };
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(updated));
    
    // Set start date if not exists
    if (!localStorage.getItem(STORAGE_KEYS.START_DATE)) {
        localStorage.setItem(STORAGE_KEYS.START_DATE, new Date().toISOString());
    }
}

function getUserData() {
    const stored = localStorage.getItem(STORAGE_KEYS.USER_DATA);
    return stored ? JSON.parse(stored) : {};
}

function loadUserData() {
    const data = getUserData();
    
    // Pre-fill forms if data exists
    if (data.peso) {
        $('#peso').value = data.peso;
        $('#pesoCaloria').value = data.peso;
    }
    
    if (data.altura) {
        $('#altura').value = data.altura;
        $('#alturaCaloria').value = data.altura;
    }
    
    if (data.idade) {
        $('#idade').value = data.idade;
    }
    
    if (data.sexo) {
        $('#sexo').value = data.sexo;
    }
    
    updateHeroStats();
    updateTrackerGoal();
}

function updateHeroStats() {
    const data = getUserData();
    
    if (data.imc) {
        $('#userIMC').textContent = data.imc;
    }
    
    if (data.dailyCalories) {
        $('#userCalories').textContent = data.dailyCalories;
    }
}

function updateDaysActive() {
    const startDate = localStorage.getItem(STORAGE_KEYS.START_DATE);
    
    if (startDate) {
        const start = new Date(startDate);
        const today = new Date();
        const diffTime = Math.abs(today - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        $('#userProgress').textContent = diffDays;
    }
}

// Make deleteMeal available globally
window.deleteMeal = deleteMeal;

// Update meals daily
setInterval(() => {
    const meals = getMeals();
    if (meals.length > 0) {
        renderMeals();
        updateTrackerSummary();
    }
}, 60000); // Check every minute

// Smooth scroll for all anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// Update active nav on scroll
window.addEventListener('scroll', () => {
    const sections = $$('section[id]');
    const scrollY = window.pageYOffset;

    sections.forEach(section => {
        const sectionHeight = section.offsetHeight;
        const sectionTop = section.offsetTop - 100;
        const sectionId = section.getAttribute('id');
        
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
            $$('.nav-link').forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${sectionId}`) {
                    link.classList.add('active');
                }
            });
        }
    });
});

console.log('🥗 NutriVida carregado com sucesso!');
