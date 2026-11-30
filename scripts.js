// ================= SHARED SCRIPTS =================

// Carrusel de imágenes
function initCarousel() {
    const carousel = document.getElementById('main-carousel');
    if (!carousel) return;

    const track = carousel.querySelector('.carousel-track');
    const slides = carousel.querySelectorAll('.carousel-slide');
    const prevBtn = carousel.querySelector('.carousel-prev');
    const nextBtn = carousel.querySelector('.carousel-next');
    const indicators = carousel.querySelectorAll('.carousel-indicator');

    let currentSlide = 0;
    let slideInterval;
    const slideCount = slides.length;
    const autoSlideDelay = 5000;

    function goToSlide(index) {
        if (index < 0) index = slideCount - 1;
        if (index >= slideCount) index = 0;

        track.style.transform = `translateX(-${index * 100}%)`;
        slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === index);
        });
        indicators.forEach((indicator, i) => {
            indicator.classList.toggle('active', i === index);
        });
        currentSlide = index;
    }

    function nextSlide() {
        goToSlide(currentSlide + 1);
    }

    function prevSlide() {
        goToSlide(currentSlide - 1);
    }

    function startAutoSlide() {
        stopAutoSlide();
        slideInterval = setInterval(nextSlide, autoSlideDelay);
    }

    function stopAutoSlide() {
        if (slideInterval) clearInterval(slideInterval);
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { prevSlide(); startAutoSlide(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { nextSlide(); startAutoSlide(); });

    indicators.forEach((indicator, i) => {
        indicator.addEventListener('click', () => { goToSlide(i); startAutoSlide(); });
    });

    carousel.addEventListener('mouseenter', stopAutoSlide);
    carousel.addEventListener('mouseleave', startAutoSlide);

    // Touch/swipe support
    let touchStartX = 0;
    carousel.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].clientX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
            if (diff > 0) nextSlide(); else prevSlide();
            startAutoSlide();
        }
    }, { passive: true });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (carousel.matches(':hover')) {
            if (e.key === 'ArrowLeft') { prevSlide(); startAutoSlide(); }
            if (e.key === 'ArrowRight') { nextSlide(); startAutoSlide(); }
        }
    });

    // Initialize
    goToSlide(0);
    startAutoSlide();
}

// Actualizar hora del servidor
function updateServerTime() {
    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    const el = document.getElementById('server-time');
    if (el) el.textContent = `${hrs}:${mins}:${secs}`;
}
setInterval(updateServerTime, 1000);
updateServerTime();

// Sistema de Pestañas (Ranking)
function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            const target = document.getElementById(btn.dataset.tab);
            if (target) target.classList.add('active');
        });
    });
}

// Modal de Inicio de Sesión
function initModal() {
    const modal = document.getElementById('modal-login');
    const btnLogin = document.getElementById('btn-login');
    const closeModal = document.getElementById('close-modal');
    const loginForm = modal?.querySelector('form') || modal?.querySelector('.modal form');

    // Check existing session
    checkSession();

    if (btnLogin && modal) {
        btnLogin.addEventListener('click', (e) => {
            e.preventDefault();
            if (isLoggedIn()) {
                window.location.href = 'perfil.html';
            } else {
                modal.classList.add('open');
            }
        });
    }
    if (closeModal && modal) {
        closeModal.addEventListener('click', () => {
            modal.classList.remove('open');
        });
    }
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('open');
        });
    }

    // Handle login form submit
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = loginForm.querySelector('input[type="text"]').value.trim();
            const password = loginForm.querySelector('input[type="password"]').value;
            handleLogin(username, password);
        });
    }
}

function isLoggedIn() {
    const session = localStorage.getItem('zupreme_session');
    return !!session;
}

function checkSession() {
    const session = localStorage.getItem('zupreme_session');
    const btnLogin = document.getElementById('btn-login');
    
    if (session && btnLogin) {
        const user = JSON.parse(session);
        btnLogin.textContent = `👤 ${user.username}`;
        btnLogin.classList.remove('btn-outline');
        btnLogin.classList.add('btn-primary');
        btnLogin.title = 'Clic para cerrar sesión';
    }
}

async function handleLogin(username, password) {
    const users = JSON.parse(localStorage.getItem('zupreme_users') || '[]');
    const registeredUser = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    let user;

    if (registeredUser) {
        if (registeredUser.password !== password) {
            showToast('Usuario o contraseña incorrectos', 'error');
            return;
        }
        user = registeredUser;
    } else {
        let demoAccounts;
        try {
            const response = await fetch('cuentas-demo.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            if (!Array.isArray(data.accounts)) throw new Error('El archivo no contiene una lista de cuentas.');
            demoAccounts = data.accounts;
        } catch (error) {
            console.error('No se pudieron cargar las cuentas de demostración.', error);
            showToast('No se pudieron cargar las cuentas de prueba', 'error');
            return;
        }

        user = demoAccounts.find(account =>
            account.username.toLowerCase() === username.toLowerCase() &&
            account.password === password
        );

        if (!user) {
            showToast('Usuario o contraseña incorrectos', 'error');
            return;
        }

        user = { ...user, isDemo: true };
    }
    
    const modal = document.getElementById('modal-login');
    const submitBtn = modal?.querySelector('button[type="submit"]');
    const originalText = submitBtn?.textContent;

    if (!user) {
        showToast('Usuario no encontrado', 'error');
        return;
    }

    // In real app: verify hashed password server-side
    // For demo: accept any password for registered users
    submitBtn.disabled = true;
    submitBtn.textContent = 'Ingresando...';

    setTimeout(() => {
        const session = {
            username: user.username,
            email: user.email || '',
            createdAt: user.createdAt || '',
            isDemo: user.isDemo === true,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('zupreme_session', JSON.stringify(session));
        
        if (modal) modal.classList.remove('open');
        showToast(`¡Bienvenido, ${user.username}!`, 'success');
        checkSession();
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        window.location.href = 'perfil.html';
    }, 800);
}

function logout() {
    localStorage.removeItem('zupreme_session');
    const btnLogin = document.getElementById('btn-login');
    if (btnLogin) {
        btnLogin.textContent = 'Iniciar Sesión';
        btnLogin.classList.remove('btn-primary');
        btnLogin.classList.add('btn-outline');
        btnLogin.title = '';
    }
    showToast('Sesión cerrada', 'info');
}

function showToast(message, type = 'info') {
    const colors = {
        success: 'var(--status-online)',
        error: 'var(--status-danger)',
        info: 'var(--accent-gold)'
    };
    const icons = {
        success: '<polyline points="20 6 9 17 4 12"/>',
        error: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
        info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
    };

    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 1000;
        background: var(--bg-panel); border: 1px solid ${colors[type]};
        padding: 1rem 1.5rem; border-radius: 8px; color: ${colors[type]};
        box-shadow: 0 4px 20px ${colors[type].replace(')', ', 0.3)').replace('rgb', 'rgba')};
        animation: slideIn 0.3s ease; display: flex; align-items: center; gap: 0.5rem;
    `;
    toast.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icons[type]}</svg> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.animation = 'slideOut 0.3s ease'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// Contadores de eventos
function updateTimers() {
    const bloodEl = document.getElementById('timer-blood');
    const chaosEl = document.getElementById('timer-chaos');

    if (bloodEl) {
        const blood = bloodEl.textContent.split(':').map(Number);
        let [h, m, s] = blood;
        s--;
        if (s < 0) { s = 59; m--; }
        if (m < 0) { m = 59; h--; }
        if (h < 0) { h = 0; m = 0; s = 0; }
        bloodEl.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    }

    if (chaosEl) {
        const chaos = chaosEl.textContent.split(':').map(Number);
        let [h, m, s] = chaos;
        s--;
        if (s < 0) { s = 59; m--; }
        if (m < 0) { m = 59; h--; }
        if (h < 0) { h = 0; m = 0; s = 0; }
        chaosEl.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    }
}
setInterval(updateTimers, 1000);

// Resaltar enlace activo en navegación según página actual
function initActiveNav() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage || (currentPage === 'index.html' && href === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

function initProfilePage() {
    const profilePage = document.getElementById('profile-page');
    if (!profilePage) return;

    const storedSession = localStorage.getItem('zupreme_session');
    if (!storedSession) {
        window.location.replace('index.html');
        return;
    }

    let session;
    try {
        session = JSON.parse(storedSession);
    } catch (error) {
        console.error('La sesión guardada no tiene un formato válido.', error);
        localStorage.removeItem('zupreme_session');
        window.location.replace('index.html');
        return;
    }

    if (!session || typeof session.username !== 'string' || !session.username.trim()) {
        localStorage.removeItem('zupreme_session');
        window.location.replace('index.html');
        return;
    }

    const username = session.username.trim();
    const account = JSON.parse(localStorage.getItem('zupreme_users') || '[]')
        .find(user => user.username.toLowerCase() === username.toLowerCase());
    const email = account?.email || session.email || 'No agregado';
    const joinedDate = account?.createdAt || session.createdAt;
    const storedProfiles = JSON.parse(localStorage.getItem('zupreme_profiles') || '{}');
    const profileKey = username.toLowerCase();
    const profileData = storedProfiles[profileKey] || {};

    profilePage.querySelectorAll('[data-account-username]').forEach(element => {
        element.textContent = username;
    });

    const menuUsername = document.getElementById('account-menu-username');
    const heroUsername = document.getElementById('account-hero-username');
    const avatar = document.getElementById('account-avatar');
    const emailField = document.getElementById('account-email');
    const profileEmailField = document.getElementById('profile-email');
    const memberSinceField = document.getElementById('account-member-since');
    const profileMemberSinceField = document.getElementById('profile-member-since');
    const countryField = document.getElementById('profile-country-value');
    const genderField = document.getElementById('profile-gender-value');
    const phoneField = document.getElementById('profile-phone-value');
    const phoneEditorButton = profilePage.querySelector('[data-open-editor="phone"]');
    const emailVisibilityButton = document.getElementById('toggle-email-visibility');
    const saveStatus = document.getElementById('profile-save-status');

    if (menuUsername) menuUsername.textContent = username;
    if (heroUsername) heroUsername.textContent = username;
    if (avatar) avatar.textContent = username.charAt(0).toUpperCase();
    if (memberSinceField || profileMemberSinceField) {
        const date = new Date(joinedDate);
        const memberSince = !joinedDate || Number.isNaN(date.getTime())
            ? 'Cuenta de prueba'
            : date.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
        if (memberSinceField) memberSinceField.textContent = memberSince;
        if (profileMemberSinceField) profileMemberSinceField.textContent = memberSince;
    }

    function updateEmailDisplay(isRevealed) {
        const hasEmail = email !== 'No agregado';
        const emailText = !hasEmail
            ? 'No agregado'
            : isRevealed ? email : 'Oculto por privacidad';
        if (emailField) emailField.textContent = emailText;
        if (profileEmailField) profileEmailField.textContent = emailText;
        if (emailVisibilityButton) {
            emailVisibilityButton.disabled = !hasEmail;
            emailVisibilityButton.textContent = !hasEmail ? 'No agregado' : isRevealed ? 'Ocultar' : 'Mostrar';
            emailVisibilityButton.setAttribute('aria-pressed', String(isRevealed));
        }
    }

    function updateProfileFields() {
        if (countryField) countryField.textContent = profileData.country || 'Sin especificar';
        if (genderField) genderField.textContent = profileData.gender || 'Sin especificar';
        if (phoneField) phoneField.textContent = profileData.phone || 'Sin agregar';
        if (phoneEditorButton) phoneEditorButton.textContent = profileData.phone ? 'Editar' : 'Agregar';
    }

    updateEmailDisplay(false);
    updateProfileFields();

    if (emailVisibilityButton) {
        emailVisibilityButton.addEventListener('click', () => {
            const isRevealed = emailVisibilityButton.getAttribute('aria-pressed') !== 'true';
            updateEmailDisplay(isRevealed);
        });
    }

    function setEditorOpen(field, isOpen) {
        const form = document.getElementById(`profile-${field}-form`);
        const button = profilePage.querySelector(`[data-open-editor="${field}"]`);
        if (!form || !button) return;

        const input = form.elements.namedItem(field);
        if (isOpen && input) input.value = profileData[field] || '';
        form.hidden = !isOpen;
        button.setAttribute('aria-expanded', String(isOpen));
    }

    profilePage.querySelectorAll('[data-open-editor]').forEach(button => {
        button.addEventListener('click', () => {
            const field = button.dataset.openEditor;
            const form = document.getElementById(`profile-${field}-form`);
            setEditorOpen(field, Boolean(form && form.hidden));
        });
    });

    profilePage.querySelectorAll('[data-cancel-editor]').forEach(button => {
        button.addEventListener('click', () => setEditorOpen(button.dataset.cancelEditor, false));
    });

    profilePage.querySelectorAll('[data-profile-form]').forEach(form => {
        form.addEventListener('submit', event => {
            event.preventDefault();
            const field = form.dataset.profileForm;
            const formData = new FormData(form);
            profileData[field] = String(formData.get(field) || '').trim();
            storedProfiles[profileKey] = profileData;

            try {
                localStorage.setItem('zupreme_profiles', JSON.stringify(storedProfiles));
            } catch (error) {
                console.error('No se pudieron guardar los datos del perfil.', error);
                if (saveStatus) {
                    saveStatus.textContent = 'No se pudieron guardar los cambios. Inténtalo nuevamente.';
                    saveStatus.hidden = false;
                }
                return;
            }

            updateProfileFields();
            setEditorOpen(field, false);
            if (saveStatus) {
                saveStatus.textContent = 'Tus datos se actualizaron correctamente.';
                saveStatus.hidden = false;
            }
        });
    });

    const logoutButton = document.getElementById('account-logout');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            localStorage.removeItem('zupreme_session');
            window.location.href = 'index.html';
        });
    }
}

// Inicializar todo al cargar
document.addEventListener('DOMContentLoaded', () => {
    initCarousel();
    initTabs();
    initModal();
    initActiveNav();
    initProfilePage();
});