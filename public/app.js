let allResults = [];
let categories = new Set();

document.addEventListener('DOMContentLoaded', async () => {
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const modal = document.getElementById('diplomaModal');
    const closeBtn = document.querySelector('.close-btn');

    // Load Data
    try {
        const response = await fetch('results.json');
        if (!response.ok) throw new Error('Network response was not ok');
        allResults = await response.json();
        
        extractCategories();
        populateCategoryFilter();
        renderResults(allResults);
    } catch (error) {
        console.error('Error loading results:', error);
        document.getElementById('resultsBody').innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--danger);">Error cargando los resultados. Por favor intenta más tarde.</td></tr>`;
    }

    // Event Listeners for Filters
    searchInput.addEventListener('input', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);

    // Modal Close Events
    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
});

function extractCategories() {
    allResults.forEach(result => {
        if (result.categoria) {
            categories.add(result.categoria);
        }
    });
}

function populateCategoryFilter() {
    const filter = document.getElementById('categoryFilter');
    const sortedCategories = Array.from(categories).sort();
    
    sortedCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        filter.appendChild(option);
    });
}

function parseTime(timeStr) {
    if (!timeStr || timeStr === '--') return null;
    const parts = timeStr.split(':').map(Number);
    if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
    }
    return null;
}

function formatDiff(diffSeconds) {
    if (diffSeconds === 0) return '--';
    const h = Math.floor(diffSeconds / 3600);
    const m = Math.floor((diffSeconds % 3600) / 60);
    const s = diffSeconds % 60;
    
    if (h > 0) {
        return `+${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    } else if (m > 0) {
        return `+${m}:${s.toString().padStart(2, '0')}`;
    } else {
        return `+${s}`;
    }
}

function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const selectedCategory = document.getElementById('categoryFilter').value;

    let categoryResults = allResults;

    if (selectedCategory !== 'ALL') {
        // Filter by category and exclude those who didn't finish
        categoryResults = allResults.filter(r => 
            r.categoria === selectedCategory && 
            r.puesto !== 'DNF' && 
            r.puesto !== 'DSQ' && 
            r.puesto !== 'DNS'
        );
        
        let leaderTime = null;
        let pos = 1;
        
        categoryResults = categoryResults.map(r => {
            let newPuesto = r.puesto;
            let newDiferencia = r.diferencia;
            
            if (r.puesto !== 'DNF' && r.puesto !== 'DSQ') {
                newPuesto = pos++;
                const timeSecs = parseTime(r.tiempo);
                if (leaderTime === null && timeSecs !== null) {
                    leaderTime = timeSecs;
                    newDiferencia = '--';
                } else if (timeSecs !== null) {
                    newDiferencia = formatDiff(timeSecs - leaderTime);
                }
            }
            return { ...r, puesto: newPuesto, diferencia: newDiferencia };
        });
    }

    const finalResults = categoryResults.filter(result => {
        return result.nombre.toLowerCase().includes(searchTerm) || 
               result.placa.toLowerCase().includes(searchTerm);
    });

    renderResults(finalResults);
}

function getPositionClass(pos) {
    if (pos === 1) return 'pos-1';
    if (pos === 2) return 'pos-2';
    if (pos === 3) return 'pos-3';
    if (pos === 'DNF') return 'pos-dnf';
    if (pos === 'DSQ') return 'pos-dsq';
    return '';
}

function renderResults(results) {
    const tbody = document.getElementById('resultsBody');
    const noResults = document.getElementById('noResults');
    const tableDiv = document.querySelector('.table-responsive');

    tbody.innerHTML = '';

    if (results.length === 0) {
        tableDiv.classList.add('hidden');
        noResults.classList.remove('hidden');
        return;
    }

    tableDiv.classList.remove('hidden');
    noResults.classList.add('hidden');

    results.forEach(result => {
        const tr = document.createElement('tr');
        
        const posClass = getPositionClass(result.puesto);
        const posDisplay = typeof result.puesto === 'number' ? `#${result.puesto}` : result.puesto;

        let diplomaBtn = '';
        if (result.diploma) {
            diplomaBtn = `<button class="btn btn-diploma" onclick="openDiploma('${result.diploma}')">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                            Ver Diploma
                          </button>`;
        } else {
            diplomaBtn = `<span style="color: var(--text-secondary); font-size: 0.8rem;">No disponible</span>`;
        }

        tr.innerHTML = `
            <td class="${posClass}">${posDisplay}</td>
            <td><strong>${result.placa}</strong></td>
            <td>${result.nombre}</td>
            <td><span class="badge">${result.categoria}</span></td>
            <td>${result.ciudad || '-'}</td>
            <td>${result.tiempo}</td>
            <td>${result.diferencia}</td>
            <td>${diplomaBtn}</td>
        `;
        tbody.appendChild(tr);
    });
}

function openDiploma(diplomaPath) {
    // Open the PDF directly in a new tab instead of a modal to guarantee it shows
    const encodedPath = encodeURI(diplomaPath) + '?v=' + new Date().getTime();
    window.open(encodedPath, '_blank');
}

function closeModal() {
    const modal = document.getElementById('diplomaModal');
    const iframe = document.getElementById('diplomaFrame');
    
    modal.classList.remove('active');
    setTimeout(() => {
        iframe.src = ''; // Clear src after animation
    }, 300);
    document.body.style.overflow = '';
}
