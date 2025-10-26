async function loadPage(pageName) {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading">Loading...</div>';
    
    try {
        const response = await fetch(`pages/${pageName}.html`);
        if (!response.ok) throw new Error('Page not found');
        
        const html = await response.text();
        contentArea.innerHTML = html;
        
        appState.currentPage = pageName;
        
        setTimeout(() => {
            updateAllUI();
        }, 100);
        
    } catch (error) {
        contentArea.innerHTML = '<div class="loading">Error loading page. Please try again.</div>';
        console.error('Error loading page:', error);
    }
}

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            const pageName = this.getAttribute('data-page');
            loadPage(pageName);
            
            if (window.innerWidth <= 768) {
                document.getElementById('sidebar').classList.remove('active');
            }
        });
    });
}

function initMobileMenu() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });
    
    document.addEventListener('click', (event) => {
        if (window.innerWidth <= 768) {
            if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
                sidebar.classList.remove('active');
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initMobileMenu();
    
    loadPage('live-feed');
    
    setInterval(updateTopStats, 2000);
    
    setInterval(() => {
        if (appState.currentPage === 'live-feed') {
            displayRealCameraFrame();
            updateLiveFeedTimestamp();
        } else if (appState.currentPage === 'node-status') {
            updateNodeStatus();
        } else if (appState.currentPage === 'performance') {
            updatePerformanceMetrics();
        } else if (appState.currentPage === 'failover') {
            updateFailoverTimeline();
        } else if (appState.currentPage === 'details') {
            updateSystemLogs();
        }
    }, 2000);
});
