/**
 * Executive Dashboard Logic for Satree Kamphaengphet School
 * Features:
 * - Dynamic data fetching from Google Sheet CSV Export
 * - Cache-busting query parameter for real-time updates
 * - Client-side robust CSV parsing
 * - KPI Calculations & number formatting
 * - Interactive charts using Chart.js (Budget by Dept & Status distribution)
 * - Filtering (Dept, Status) & instant search (Name, Owner, Code)
 * - Column sorting (Code, Name, Owner, Dept, Budget, Spent, Remaining, Progress, Status)
 * - Persisted Light/Dark theme toggle with dynamic chart recoloring
 */

// Global State
let globalProjects = [];
let filteredProjects = [];
let budgetChartInstance = null;
let statusChartInstance = null;
let activeSortColumn = 'code';
let activeSortOrder = 'asc'; // 'asc' or 'desc'

// Config
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1eNeqP5BLo-CnRuQA517EW_tDQtz_Eis3XDRHIo9BEkU/export?format=csv';

// Fallback Mock Data for Offline/Local file access (CORS block)
const MOCK_DATA = [
    { code: "0001", name: "อบรมเชิงปฏิบัติการสร้างสื่อดิจิทัล", owner: "นางสาวอรนุช สมบัติ", dept: "วิชาการ", budget: 85000, spent: 10500, remaining: 74500, progress: 12.35, status: "อยู่ระหว่างดำเนินการ", docUrl: "https://drive.google.com/file/d/1eNeqP5BLo-CnRuQA517EW_tDQtz_Eis3XDRHIo9BEkU/view" },
    { code: "0002", name: "พัฒนาทักษะการเรียนรู้ด้วย AI", owner: "นายปกรณ์ อินทรา", dept: "วิทยาศาสตร์และเทคโนโลยี", budget: 120000, spent: 32000, remaining: 88000, progress: 26.67, status: "อยู่ระหว่างดำเนินการ", docUrl: "https://drive.google.com/file/d/1eNeqP5BLo-CnRuQA517EW_tDQtz_Eis3XDRHIo9BEkU/view" },
    { code: "0003", name: "กิจกรรมเรียนรู้ร่วมชุมชน", owner: "นางสาวจิตราภรณ์ ทองแท้", dept: "สังคมศึกษา", budget: 60000, spent: 0, remaining: 60000, progress: 0.00, status: "ยังไม่ดำเนินการ", docUrl: "" },
    { code: "0004", name: "อบรมพัฒนาบุคลากร", owner: "นางสาวกฤติยา พลหาญ", dept: "งบประมาณและสินทรัพย์", budget: 20000, spent: 20000, remaining: 0, progress: 100.00, status: "ดำเนินการแล้ว", docUrl: "https://drive.google.com/file/d/1eNeqP5BLo-CnRuQA517EW_tDQtz_Eis3XDRHIo9BEkU/view" },
    { code: "0005", name: "อบรมภาวะผู้นำให้นักเรียน", owner: "นางสาวกฤติยา พลหาญ", dept: "วิชาการ", budget: 20000, spent: 0, remaining: 20000, progress: 0.00, status: "ยังไม่ดำเนินการ", docUrl: "" },
    { code: "0006", name: "เสริมสร้างศักยภาพครูด้วยนวัตกรรม 2", owner: "นางสาวกฤติยา พลหาญ", dept: "วิชาการ", budget: 20000, spent: 10000, remaining: 10000, progress: 50.00, status: "อยู่ระหว่างดำเนินการ", docUrl: "" }
];

const MAP_KEYS = {
    code: 'รหัสโครงการ',
    name: 'ชื่อโครงการ',
    owner: 'ผู้รับผิดชอบ',
    dept: 'กลุ่มงาน',
    budget: 'งบประมาณ',
    spent: 'ใช้ไปแล้ว',
    remaining: 'คงเหลือ',
    progress: 'ความคืบหน้า',
    status: 'สถานะ'
};

// DOM Elements
const syncStatusEl = document.getElementById('syncStatus');
const btnRefresh = document.getElementById('btnRefresh');
const themeToggle = document.getElementById('themeToggle');
const searchInput = document.getElementById('searchInput');
const filterDept = document.getElementById('filterDept');
const filterStatus = document.getElementById('filterStatus');
const projectTableBody = document.getElementById('projectTableBody');

// Document Modal Elements
const documentModal = document.getElementById('documentModal');
const btnCloseModal = document.getElementById('btnCloseModal');
const modalProjectName = document.getElementById('modalProjectName');
const modalProjectCode = document.getElementById('modalProjectCode');
const centralDocArea = document.getElementById('centralDocArea');
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const localDocList = document.getElementById('localDocList');
const uploadLink = document.getElementById('uploadLink');

let activeProjectCodeForModal = null;

// KPIs
const kpiTotalProjects = document.getElementById('kpiTotalProjects');
const kpiTotalBudget = document.getElementById('kpiTotalBudget');
const kpiSpentBudget = document.getElementById('kpiSpentBudget');
const kpiSpentPercent = document.getElementById('kpiSpentPercent');
const kpiRemainingBudget = document.getElementById('kpiRemainingBudget');
const kpiRemainingPercent = document.getElementById('kpiRemainingPercent');
const kpiAvgProgress = document.getElementById('kpiAvgProgress');
const kpiAvgProgressBar = document.getElementById('kpiAvgProgressBar');

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup Theme
    initTheme();

    // 2. Fetch Data
    fetchDashboardData();

    // 3. Setup Event Listeners
    btnRefresh.addEventListener('click', fetchDashboardData);
    themeToggle.addEventListener('click', toggleTheme);
    searchInput.addEventListener('input', handleFilterChange);
    filterDept.addEventListener('change', handleFilterChange);
    filterStatus.addEventListener('change', handleFilterChange);
    
    // Table Sorting Headers
    document.querySelectorAll('.project-table th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const sortProp = th.getAttribute('data-sort');
            handleSort(sortProp);
        });
    });

    // 4. Setup Document Modal Event Listeners
    if (btnCloseModal) {
        btnCloseModal.addEventListener('click', closeDocModal);
    }
    
    window.addEventListener('click', (e) => {
        if (e.target === documentModal) {
            closeDocModal();
        }
    });

    if (uploadLink && fileInput) {
        uploadLink.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', handleFileSelect);
    }

    if (uploadArea) {
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleFiles(files);
            }
        });
    }
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('school-dashboard-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('school-dashboard-theme', newTheme);
    
    // Re-render charts with new theme colors
    if (globalProjects.length > 0) {
        initCharts(globalProjects);
    }
}

// Fetch and Parse Data
async function fetchDashboardData() {
    updateSyncStatus('warning', 'กำลังโหลดข้อมูล...', true);
    
    // Append cachebuster to bypass browser/CDN caches for real-time updates
    const cacheBuster = `&cb=${new Date().getTime()}`;
    const urlWithCacheBuster = SHEET_URL + cacheBuster;

    try {
        const response = await fetch(urlWithCacheBuster);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const csvText = await response.text();
        const rawData = parseCSV(csvText);
        
        if (rawData.length === 0) {
            throw new Error('ไม่พบข้อมูลในระบบหรือไฟล์ว่างเปล่า');
        }

        // Process data
        globalProjects = processProjectData(rawData);
        filteredProjects = [...globalProjects];

        // Fill Filter Dropdown
        populateDeptFilter(globalProjects);

        // Update UI
        hideOfflineWarning();
        updateUI();
        updateSyncStatus('success', `อัปเดตล่าสุด: ${new Date().toLocaleTimeString('th-TH')} น.`, false);
    } catch (error) {
        console.error('Error fetching/parsing dashboard data. Falling back to local cache/mock data:', error);
        
        // Load fallback mock data
        globalProjects = JSON.parse(JSON.stringify(MOCK_DATA));
        filteredProjects = [...globalProjects];

        // Fill Filter Dropdown & Update UI with mock data
        populateDeptFilter(globalProjects);
        updateUI();

        // Show offline warning banner to guide the user
        showOfflineWarning();
        updateSyncStatus('warning', 'ใช้งานข้อมูลล่าสุด (ออฟไลน์)', false);
    }
}

// Show/Hide Warning Banner for Local File Open (CORS restriction)
function showOfflineWarning() {
    if (document.getElementById('offlineWarning')) return;
    
    const warning = document.createElement('div');
    warning.id = 'offlineWarning';
    warning.className = 'warning-banner glass';
    warning.style.marginBottom = '1.5rem';
    warning.innerHTML = `
        <div class="warning-content">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="warning-banner-icon">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <div>
                <strong>เปิดดูไฟล์แบบ Local (เครื่องส่วนตัว):</strong> เนื่องจากระบบความปลอดภัยของเว็บเบราว์เซอร์ทำการบล็อกการเชื่อมต่อ (CORS) เมื่อเปิดดูไฟล์ในเครื่องโดยตรง ระบบจึงแสดงผลด้วย <strong>ข้อมูลจำลองล่าสุด</strong> 
                <span class="warning-details">(การเชื่อมต่อสดดึงข้อมูลโดยตรงจาก Google Sheets จะทำงานโดยอัตโนมัติเมื่อท่านอัปโหลดไฟล์ชุดนี้ขึ้น GitHub Pages หรือเปิดใช้งานผ่านระบบ Web Server)</span>
            </div>
        </div>
    `;
    
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.insertBefore(warning, mainContent.firstChild);
    }
}

function hideOfflineWarning() {
    const warning = document.getElementById('offlineWarning');
    if (warning) {
        warning.remove();
    }
}

// RFC 4180 Compliant CSV Parser
function parseCSV(text) {
    // Strip UTF-8 Byte Order Mark (BOM) if present at the beginning of the file
    if (text.startsWith('\ufeff')) {
        text = text.substring(1);
    }
    
    const lines = [];
    let row = [""];
    let insideQuote = false;
    
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];
        
        if (char === '"') {
            if (insideQuote && nextChar === '"') {
                row[row.length - 1] += '"';
                i++; // Skip next quote
            } else {
                insideQuote = !insideQuote;
            }
        } else if (char === ',' && !insideQuote) {
            row.push("");
        } else if ((char === '\r' || char === '\n') && !insideQuote) {
            if (char === '\r' && nextChar === '\n') {
                i++;
            }
            lines.push(row);
            row = [""];
        } else {
            row[row.length - 1] += char;
        }
    }
    if (row.length > 1 || row[0] !== "") {
        lines.push(row);
    }
    
    if (lines.length === 0) return [];
    
    // Clean headers and strip any remaining BOM characters
    const headers = lines[0].map(h => h.trim().replace(/^\uFEFF/, ''));
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i];
        if (values.length < headers.length) continue;
        
        const obj = {};
        headers.forEach((header, idx) => {
            obj[header] = values[idx] ? values[idx].trim() : "";
        });
        data.push(obj);
    }
    return data;
}

// Convert string values to numbers and format objects
function processProjectData(rawData) {
    const parseNum = (val) => {
        if (!val) return 0;
        const clean = val.toString().replace(/[^0-9.-]/g, '');
        const num = parseFloat(clean);
        return isNaN(num) ? 0 : num;
    };

    return rawData.map(item => {
        const budget = parseNum(item[MAP_KEYS.budget]);
        const spent = parseNum(item[MAP_KEYS.spent]);
        
        // If remaining is empty or missing, calculate it as budget - spent
        const rawRemaining = item[MAP_KEYS.remaining];
        const remaining = rawRemaining ? parseNum(rawRemaining) : (budget - spent);
        
        const progress = parseNum(item[MAP_KEYS.progress]);
        
        // Ensure status falls back to "ยังไม่ดำเนินการ" if blank
        let status = item[MAP_KEYS.status] || 'ยังไม่ดำเนินการ';
        status = status.trim();

        // Find document link dynamically (can be 'เอกสารจัดซื้อจัดจ้าง' or 'ลิงก์เอกสาร')
        const docKey = Object.keys(item).find(k => {
            const cleanKey = k.trim().replace(/^\uFEFF/, '');
            return cleanKey === 'เอกสารจัดซื้อจัดจ้าง' || cleanKey === 'ลิงก์เอกสาร';
        });
        const docUrl = docKey ? item[docKey] : '';

        return {
            code: item[MAP_KEYS.code] || 'N/A',
            name: item[MAP_KEYS.name] || 'ไม่มีชื่อโครงการ',
            owner: item[MAP_KEYS.owner] || 'ไม่ระบุ',
            dept: item[MAP_KEYS.dept] || 'อื่น ๆ',
            budget: budget,
            spent: spent,
            remaining: remaining,
            progress: progress,
            status: status,
            docUrl: docUrl
        };
    });
}

// Populate department filter dropdown
function populateDeptFilter(projects) {
    const currentSelection = filterDept.value;
    const depts = [...new Set(projects.map(p => p.dept))].filter(d => d).sort();
    
    filterDept.innerHTML = '<option value="">ทุกกลุ่มงาน</option>';
    depts.forEach(dept => {
        const option = document.createElement('option');
        option.value = dept;
        option.textContent = dept;
        filterDept.appendChild(option);
    });
    
    // Restore selection if it still exists
    if (depts.includes(currentSelection)) {
        filterDept.value = currentSelection;
    }
}

// Update Sync Indicator status
function updateSyncStatus(type, message, isLoading) {
    const indicator = syncStatusEl.querySelector('.status-indicator');
    const text = syncStatusEl.querySelector('.status-text');
    const refreshIcon = document.getElementById('refreshIcon');

    indicator.className = `status-indicator ${type}`;
    text.textContent = message;

    if (isLoading) {
        refreshIcon.classList.add('icon-spin');
        btnRefresh.disabled = true;
    } else {
        refreshIcon.classList.remove('icon-spin');
        btnRefresh.disabled = false;
    }
}

// UI Rendering orchestrator
function updateUI() {
    calculateKPIs(filteredProjects);
    initCharts(filteredProjects);
    renderTable();
}

// KPI Calculations
function calculateKPIs(projects) {
    const totalProjects = projects.length;
    
    let totalBudget = 0;
    let totalSpent = 0;
    let totalRemaining = 0;
    let totalProgressSum = 0;

    projects.forEach(p => {
        totalBudget += p.budget;
        totalSpent += p.spent;
        totalRemaining += p.remaining;
        totalProgressSum += p.progress;
    });

    const avgProgress = totalProjects > 0 ? (totalProgressSum / totalProjects) : 0;
    const spentPercent = totalBudget > 0 ? ((totalSpent / totalBudget) * 100) : 0;
    const remainingPercent = totalBudget > 0 ? ((totalRemaining / totalBudget) * 100) : 0;

    // Formatting Helpers
    const formatCurrency = (val) => {
        return new Intl.NumberFormat('th-TH', {
            style: 'currency',
            currency: 'THB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(val);
    };

    const formatPercent = (val) => {
        return new Intl.NumberFormat('th-TH', {
            maximumFractionDigits: 2
        }).format(val) + '%';
    };

    // Set KPI text
    kpiTotalProjects.textContent = totalProjects.toLocaleString('th-TH');
    kpiTotalBudget.textContent = formatCurrency(totalBudget);
    kpiSpentBudget.textContent = formatCurrency(totalSpent);
    kpiSpentPercent.textContent = `คิดเป็น ${formatPercent(spentPercent)} ของงบประมาณ`;
    kpiRemainingBudget.textContent = formatCurrency(totalRemaining);
    kpiRemainingPercent.textContent = `คิดเป็น ${formatPercent(remainingPercent)} ของงบประมาณ`;
    kpiAvgProgress.textContent = formatPercent(avgProgress);

    // Update Mini Progress Bar
    kpiAvgProgressBar.style.width = `${avgProgress}%`;
    kpiAvgProgressBar.className = 'progress-bar';
    if (avgProgress === 100) {
        kpiAvgProgressBar.classList.add('completed');
    } else if (avgProgress >= 70) {
        kpiAvgProgressBar.classList.add('high');
    } else if (avgProgress >= 40) {
        kpiAvgProgressBar.classList.add('mid');
    } else {
        kpiAvgProgressBar.classList.add('low');
    }
}

// Chart.js Visualizations
function initCharts(projects) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    
    // Theme-specific colors
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)';
    const textColor = isDark ? '#9ca3af' : '#475569';
    const tooltipBg = isDark ? '#1f2937' : '#ffffff';
    const tooltipBorder = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const tooltipText = isDark ? '#f3f4f6' : '#0f172a';

    // Chart.js Global overrides for styling
    Chart.defaults.color = textColor;
    Chart.defaults.font.family = 'Sarabun, sans-serif';
    Chart.defaults.plugins.tooltip.backgroundColor = tooltipBg;
    Chart.defaults.plugins.tooltip.borderColor = tooltipBorder;
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.titleColor = tooltipText;
    Chart.defaults.plugins.tooltip.bodyColor = tooltipText;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;

    // --- CHART 1: Budget by Department ---
    // Group budget and spent by department
    const deptMap = {};
    projects.forEach(p => {
        if (!deptMap[p.dept]) {
            deptMap[p.dept] = { budget: 0, spent: 0 };
        }
        deptMap[p.dept].budget += p.budget;
        deptMap[p.dept].spent += p.spent;
    });

    const deptLabels = Object.keys(deptMap).sort();
    const budgetData = deptLabels.map(l => deptMap[l].budget);
    const spentData = deptLabels.map(l => deptMap[l].spent);

    // Destroy existing budget chart if any
    if (budgetChartInstance) {
        budgetChartInstance.destroy();
    }

    const budgetCtx = document.getElementById('budgetChart').getContext('2d');
    budgetChartInstance = new Chart(budgetCtx, {
        type: 'bar',
        data: {
            labels: deptLabels,
            datasets: [
                {
                    label: 'งบประมาณจัดสรร',
                    data: budgetData,
                    backgroundColor: isDark ? 'rgba(139, 92, 246, 0.65)' : 'rgba(109, 40, 217, 0.75)',
                    borderColor: isDark ? '#a78bfa' : '#6d28d9',
                    borderWidth: 1.5,
                    borderRadius: 4
                },
                {
                    label: 'งบประมาณใช้ไป',
                    data: spentData,
                    backgroundColor: isDark ? 'rgba(236, 72, 153, 0.65)' : 'rgba(219, 39, 119, 0.75)',
                    borderColor: isDark ? '#f472b6' : '#db2777',
                    borderWidth: 1.5,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        boxWidth: 12,
                        font: { size: 12, family: 'Kanit' }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: {
                        font: { size: 10 },
                        callback: function(value) {
                            return '฿' + (value >= 1000 ? (value / 1000) + 'k' : value);
                        }
                    }
                }
            }
        }
    });

    // --- CHART 2: Status Distribution ---
    const statusCounts = {
        'ยังไม่ดำเนินการ': 0,
        'อยู่ระหว่างดำเนินการ': 0,
        'ดำเนินการแล้ว': 0
    };

    projects.forEach(p => {
        if (statusCounts.hasOwnProperty(p.status)) {
            statusCounts[p.status]++;
        } else {
            // fallback / mismatch
            statusCounts['ยังไม่ดำเนินการ']++;
        }
    });

    // Destroy existing status chart if any
    if (statusChartInstance) {
        statusChartInstance.destroy();
    }

    const statusCtx = document.getElementById('statusChart').getContext('2d');
    
    // Status colors mapping
    const statusColors = {
        'ยังไม่ดำเนินการ': isDark ? '#f59e0b' : '#d97706',
        'อยู่ระหว่างดำเนินการ': isDark ? '#3b82f6' : '#2563eb',
        'ดำเนินการแล้ว': isDark ? '#10b981' : '#059669'
    };

    const statusLabels = Object.keys(statusCounts);
    const statusData = statusLabels.map(l => statusCounts[l]);
    const statusBgColors = statusLabels.map(l => statusColors[l] + 'bf'); // opacity
    const statusBorderColors = statusLabels.map(l => statusColors[l]);

    statusChartInstance = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
            labels: statusLabels,
            datasets: [{
                data: statusData,
                backgroundColor: statusBgColors,
                borderColor: statusBorderColors,
                borderWidth: 2,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12,
                        padding: 15,
                        font: { size: 11, family: 'Kanit' }
                    }
                }
            }
        }
    });
}

// Table Render with filter, search and sort applied
function renderTable() {
    // Sort
    const sorted = [...filteredProjects].sort((a, b) => {
        let valA = a[activeSortColumn];
        let valB = b[activeSortColumn];

        // Type-specific comparison
        if (typeof valA === 'string') {
            valA = valA.toLowerCase();
            valB = valB.toLowerCase();
            return activeSortOrder === 'asc' 
                ? valA.localeCompare(valB, 'th') 
                : valB.localeCompare(valA, 'th');
        } else {
            // number
            return activeSortOrder === 'asc' ? valA - valB : valB - valA;
        }
    });

    // Clean current rows
    projectTableBody.innerHTML = '';

    if (sorted.length === 0) {
        projectTableBody.innerHTML = `<tr><td colspan="10" class="text-center py-8 text-secondary">ไม่พบรายการโครงการตามเงื่อนไขที่กำหนด</td></tr>`;
        return;
    }

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('th-TH', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(val);
    };

    sorted.forEach(p => {
        const tr = document.createElement('tr');

        // Status Badge class mapping
        let statusBadgeClass = 'status-not-started';
        if (p.status === 'ดำเนินการแล้ว') statusBadgeClass = 'status-completed';
        else if (p.status === 'อยู่ระหว่างดำเนินการ') statusBadgeClass = 'status-in-progress';

        // Progress bar subclass based on %
        let progClass = 'low';
        if (p.progress === 100) progClass = 'completed';
        else if (p.progress >= 70) progClass = 'high';
        else if (p.progress >= 40) progClass = 'mid';

        tr.innerHTML = `
            <td class="font-header">${escapeHTML(p.code)}</td>
            <td class="font-header" style="font-weight: 500; min-width: 200px;">${escapeHTML(p.name)}</td>
            <td>${escapeHTML(p.owner)}</td>
            <td><span class="badge" style="background: rgba(139,92,246,0.08); color: var(--primary-light); font-weight: normal;">${escapeHTML(p.dept)}</span></td>
            <td class="align-right font-header">฿${formatCurrency(p.budget)}</td>
            <td class="align-right font-header">${p.spent > 0 ? '฿' + formatCurrency(p.spent) : '-'}</td>
            <td class="align-right font-header" style="color: ${p.remaining < 0 ? 'var(--danger)' : 'inherit'}">฿${formatCurrency(p.remaining)}</td>
            <td>
                <div class="progress-container">
                    <div class="progress-bar-container">
                        <div class="progress-bar ${progClass}" style="width: ${p.progress}%"></div>
                    </div>
                    <span class="progress-label">${p.progress}%</span>
                </div>
            </td>
            <td><span class="badge ${statusBadgeClass}">${escapeHTML(p.status)}</span></td>
            <td class="text-center">
                <button class="btn-view-doc" onclick="openDocModal('${escapeHTML(p.code)}', '${escapeHTML(p.name.replace(/'/g, "\\'"))}', '${escapeHTML(p.docUrl)}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                    </svg>
                    <span>ดูเอกสาร</span>
                </button>
            </td>
        `;
        projectTableBody.appendChild(tr);
    });

    // Update Sorting Headers UI
    document.querySelectorAll('.project-table th.sortable').forEach(th => {
        const col = th.getAttribute('data-sort');
        th.className = 'sortable';
        if (col === activeSortColumn) {
            th.classList.add(activeSortOrder);
        }
    });
}

// Handling Search & Filters
function handleFilterChange() {
    const searchVal = searchInput.value.toLowerCase().trim();
    const deptVal = filterDept.value;
    const statusVal = filterStatus.value;

    filteredProjects = globalProjects.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchVal) || 
                              p.owner.toLowerCase().includes(searchVal) || 
                              p.code.toLowerCase().includes(searchVal);
        const matchesDept = deptVal === '' || p.dept === deptVal;
        const matchesStatus = statusVal === '' || p.status === statusVal;

        return matchesSearch && matchesDept && matchesStatus;
    });

    updateUI();
}

// Sorting logic
function handleSort(column) {
    if (activeSortColumn === column) {
        // Toggle direction
        activeSortOrder = activeSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
        // Switch column, default asc
        activeSortColumn = column;
        activeSortOrder = 'asc';
    }
    renderTable();
}

// Helper to escape HTML characters
function escapeHTML(str) {
    if (typeof str !== 'string') return str;
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// IndexedDB Setup for local file uploads
const DB_NAME = 'SchoolProcurementDB';
const DB_VERSION = 1;
const STORE_NAME = 'documents';

function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
            }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function addLocalDocument(projectCode, fileName, fileType, fileData) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const doc = {
            projectCode,
            fileName,
            fileType,
            fileData,
            uploadedAt: new Date().toISOString()
        };
        const request = store.add(doc);
        request.onsuccess = () => resolve(request.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function getLocalDocuments(projectCode) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = (e) => {
            const allDocs = e.target.result;
            const filtered = allDocs.filter(d => d.projectCode === projectCode);
            resolve(filtered);
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

async function deleteLocalDocument(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = (e) => reject(e.target.error);
    });
}

// Modal UI Control
async function openDocModal(code, name, docUrl) {
    activeProjectCodeForModal = code;
    modalProjectName.textContent = name;
    modalProjectCode.textContent = `รหัสโครงการ: ${code}`;
    
    // 1. Render Google Drive Document (Central Link)
    if (docUrl && docUrl.trim() !== '' && docUrl !== 'undefined') {
        centralDocArea.innerHTML = `
            <div class="central-doc-card">
                <span class="central-doc-card-text">📄 เอกสารหลักโครงการ (คลาวด์/Drive)</span>
                <a href="${escapeHTML(docUrl)}" target="_blank" class="btn-view-doc" style="background: var(--success-bg); color: var(--success); border-color: var(--success);">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                        <polyline points="15 3 21 3 21 9"/>
                        <line x1="10" y1="14" x2="21" y2="3"/>
                    </svg>
                    <span>เปิดเอกสาร</span>
                </a>
            </div>
        `;
    } else {
        centralDocArea.innerHTML = `
            <div class="central-doc-empty">
                ยังไม่มีการเชื่อมโยงเอกสารส่วนกลาง (สามารถเพิ่มได้โดยระบุลิงก์ในแผ่นงาน Google Sheet)
            </div>
        `;
    }
    
    // 2. Render Local Documents from IndexedDB
    await renderLocalDocList();
    
    // 3. Show Modal
    documentModal.classList.add('active');
}

function closeDocModal() {
    documentModal.classList.remove('active');
    activeProjectCodeForModal = null;
    fileInput.value = '';
}

// Expose to window object for inline onclick
window.openDocModal = openDocModal;
window.closeDocModal = closeDocModal;

async function renderLocalDocList() {
    if (!activeProjectCodeForModal) return;
    localDocList.innerHTML = '';
    
    try {
        const docs = await getLocalDocuments(activeProjectCodeForModal);
        
        docs.forEach(doc => {
            const div = document.createElement('div');
            div.className = 'local-doc-item';
            
            // format date
            const dateStr = new Date(doc.uploadedAt).toLocaleDateString('th-TH') + ' ' + new Date(doc.uploadedAt).toLocaleTimeString('th-TH', {hour: '2-digit', minute:'2-digit'}) + ' น.';
            // format size
            const sizeInBytes = Math.round((doc.fileData.length * 3) / 4);
            const sizeStr = sizeInBytes > 1024 * 1024 
                ? (sizeInBytes / (1024 * 1024)).toFixed(2) + ' MB'
                : (sizeInBytes / 1024).toFixed(1) + ' KB';

            div.innerHTML = `
                <div class="doc-info">
                    <span class="doc-name" title="${escapeHTML(doc.fileName)}">${escapeHTML(doc.fileName)}</span>
                    <span class="doc-meta">ขนาด: ${sizeStr} | อัปโหลด: ${dateStr}</span>
                </div>
                <div class="doc-actions">
                    <button class="btn-doc-action download" title="ดาวน์โหลดไฟล์" onclick="downloadFile(${doc.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                    </button>
                    <button class="btn-doc-action delete" title="ลบไฟล์" onclick="deleteFile(${doc.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            <line x1="10" y1="11" x2="10" y2="17"/>
                            <line x1="14" y1="11" x2="14" y2="17"/>
                        </svg>
                    </button>
                </div>
            `;
            localDocList.appendChild(div);
        });
    } catch (err) {
        console.error('Error rendering local document list:', err);
        localDocList.innerHTML = `<div style="color: var(--danger); text-align: center; font-size: 0.8rem; padding: 1rem;">เกิดข้อผิดพลาดในการโหลดรายการเอกสาร</div>`;
    }
}

// File Upload Logic
async function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        await handleFiles(files);
    }
}

async function handleFiles(files) {
    if (!activeProjectCodeForModal) return;
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // 5MB limit
        if (file.size > 5 * 1024 * 1024) {
            alert(`ไฟล์ ${file.name} มีขนาดใหญ่เกินไป (จำกัดไม่เกิน 5MB)`);
            continue;
        }
        
        try {
            const fileData = await fileToBase64(file);
            await addLocalDocument(activeProjectCodeForModal, file.name, file.type, fileData);
        } catch (err) {
            console.error('Error uploading file:', err);
            alert(`ไม่สามารถอัปโหลดไฟล์ ${file.name} ได้`);
        }
    }
    
    await renderLocalDocList();
    fileInput.value = '';
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// Download local file
async function downloadFile(id) {
    try {
        const db = await openDB();
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);
        
        request.onsuccess = (e) => {
            const doc = e.target.result;
            if (!doc) return;
            
            const link = document.createElement('a');
            link.href = doc.fileData;
            link.download = doc.fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        };
    } catch (err) {
        console.error('Error downloading file:', err);
        alert('เกิดข้อผิดพลาดในการดาวน์โหลดไฟล์');
    }
}

// Delete local file
async function deleteFile(id) {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบเอกสารนี้ออกจากเครื่องคอมพิวเตอร์?')) return;
    
    try {
        await deleteLocalDocument(id);
        await renderLocalDocList();
    } catch (err) {
        console.error('Error deleting file:', err);
        alert('ไม่สามารถลบไฟล์ได้');
    }
}

window.downloadFile = downloadFile;
window.deleteFile = deleteFile;
