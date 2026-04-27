/**
 * Elementum - 3D Periodic Table Engine
 * Core Logic & Visualizations
 */

class PeriodicTableApp {
    constructor() {
        this.elements = [];
        this.filteredElements = [];
        this.currentSort = 'number';
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particles = null;
        this.modal3D = {
            scene: null,
            camera: null,
            renderer: null,
            element: null
        };

        this.init();
    }

    async init() {
        this.initBackgroundScene();
        await this.loadData();
        this.renderTable();
        this.setupEventListeners();
        this.animate();
    }

    // --- DATA LOADING ---
    async loadData() {
        try {
            const response = await fetch('elements.json');
            const data = await response.json();
            this.elements = data.elements;
            this.filteredElements = [...this.elements];
        } catch (error) {
            console.error('Error loading element data:', error);
        }
    }

    // --- UI RENDERING ---
    renderTable(elements = this.elements) {
        const table = document.getElementById('periodic-table');
        table.innerHTML = '';

        elements.forEach(el => {
            const card = this.createElementCard(el);
            table.appendChild(card);
        });

        // Add stagger animation
        gsap.from('.element-card', {
            opacity: 0,
            scale: 0.5,
            y: 20,
            stagger: {
                grid: [10, 18],
                from: "center",
                amount: 1.5
            },
            duration: 0.8,
            ease: "back.out(1.7)"
        });
    }

    createElementCard(el) {
        const card = document.createElement('div');
        card.className = 'element-card';
        card.dataset.number = el.number;
        card.dataset.category = el.category;
        
        // Position in grid
        card.style.gridColumn = el.xpos;
        card.style.gridRow = el.ypos;
        
        card.innerHTML = `
            <span class="atomic-number">${el.number}</span>
            <span class="symbol">${el.symbol}</span>
            <span class="name">${el.name}</span>
            <span class="weight">${el.atomic_mass.toFixed(2)}</span>
            <div class="category-line"></div>
        `;

        card.addEventListener('click', () => this.showElementDetails(el));
        
        // 3D Tilt Effect
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = (y - centerY) / 5;
            const rotateY = (centerX - x) / 5;
            
            gsap.to(card, {
                rotateX: rotateX,
                rotateY: rotateY,
                duration: 0.5,
                ease: "power2.out"
            });
        });

        card.addEventListener('mouseleave', () => {
            gsap.to(card, {
                rotateX: 0,
                rotateY: 0,
                duration: 0.5,
                ease: "power2.out"
            });
        });
        
        return card;
    }

    // --- SEARCH & FILTERING ---
    handleSort(criteria) {
        this.elements.sort((a, b) => {
            if (criteria === 'name' || criteria === 'symbol') {
                return a[criteria].localeCompare(b[criteria]);
            }
            return (a[criteria] || 0) - (b[criteria] || 0);
        });
        this.renderTable();
    }

    handleSearch(query) {
        const q = query.toLowerCase();
        const cards = document.querySelectorAll('.element-card');
        
        cards.forEach(card => {
            const el = this.elements.find(e => e.number == card.dataset.number);
            const matches = el.name.toLowerCase().includes(q) || 
                          el.symbol.toLowerCase().includes(q) || 
                          el.number.toString().includes(q);
            
            if (matches) {
                card.style.opacity = '1';
                card.style.transform = 'scale(1)';
            } else {
                card.style.opacity = '0.2';
                card.style.transform = 'scale(0.8)';
            }
        });
    }

    // --- MODAL LOGIC ---
    showElementDetails(el) {
        const modal = document.getElementById('element-modal');
        const symbol = document.getElementById('modal-symbol');
        const name = document.getElementById('modal-name');
        const category = document.getElementById('modal-category');
        const number = document.getElementById('modal-number');
        const mass = document.getElementById('modal-mass');
        const phase = document.getElementById('modal-phase');
        const density = document.getElementById('modal-density');
        const melt = document.getElementById('modal-melt');
        const boil = document.getElementById('modal-boil');
        const summary = document.getElementById('modal-summary');
        const electronConf = document.getElementById('modal-electron-conf');

        symbol.textContent = el.symbol;
        name.textContent = el.name;
        category.textContent = el.category;
        number.textContent = el.number;
        mass.textContent = el.atomic_mass;
        phase.textContent = el.phase;
        density.textContent = el.density ? el.density + ' g/cm³' : 'N/A';
        melt.textContent = el.melt ? el.melt + ' K' : 'N/A';
        boil.textContent = el.boil ? el.boil + ' K' : 'N/A';
        summary.textContent = el.summary;
        electronConf.textContent = el.electron_configuration;

        // Set category color for neon effect
        symbol.style.setProperty('--category-color', getComputedStyle(document.documentElement).getPropertyValue(`--${this.getCategoryClass(el.category)}`));
        category.style.backgroundColor = getComputedStyle(document.documentElement).getPropertyValue(`--${this.getCategoryClass(el.category)}`);

        modal.classList.remove('hidden');
        this.initModal3D(el);
        
        gsap.from('.modal-content', {
            scale: 0.8,
            opacity: 0,
            duration: 0.5,
            ease: "power3.out"
        });
    }

    updateElementStates(temp) {
        const cards = document.querySelectorAll('.element-card');
        cards.forEach(card => {
            const el = this.elements.find(e => e.number == card.dataset.number);
            if (!el.melt && !el.boil) return;

            let state = 'solid';
            if (el.boil && temp >= el.boil) {
                state = 'gas';
            } else if (el.melt && temp >= el.melt) {
                state = 'liquid';
            }

            card.classList.remove('state-solid', 'state-liquid', 'state-gas');
            card.classList.add(`state-${state}`);
        });
    }

    getCategoryClass(cat) {
        if (cat.includes('alkali metal')) return 'alkali';
        if (cat.includes('alkaline earth metal')) return 'alkaline-earth';
        if (cat.includes('transition metal')) return 'transition';
        if (cat.includes('post-transition')) return 'post-transition';
        if (cat.includes('metalloid')) return 'metalloid';
        if (cat.includes('noble gas')) return 'noble';
        if (cat.includes('lanthanide')) return 'lanthanide';
        if (cat.includes('actinide')) return 'actinide';
        return 'nonmetal';
    }

    // --- THREE.JS BACKGROUND ---
    initBackgroundScene() {
        const container = document.getElementById('bg-canvas-container');
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        container.appendChild(this.renderer.domElement);

        // Particle System
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        for (let i = 0; i < 5000; i++) {
            vertices.push(
                THREE.MathUtils.randFloatSpread(2000),
                THREE.MathUtils.randFloatSpread(2000),
                THREE.MathUtils.randFloatSpread(2000)
            );
        }
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        const material = new THREE.PointsMaterial({ color: 0x00d2ff, size: 2, transparent: true, opacity: 0.5 });
        this.particles = new THREE.Points(geometry, material);
        this.scene.add(this.particles);

        this.camera.position.z = 500;
    }

    // --- MODAL 3D VISUALIZATION ---
    initModal3D(el) {
        const container = document.getElementById('modal-3d-container');
        container.innerHTML = ''; // Clear previous

        const width = container.clientWidth;
        const height = container.clientHeight;

        this.modal3D.scene = new THREE.Scene();
        this.modal3D.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.modal3D.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.modal3D.renderer.setSize(width, height);
        container.appendChild(this.modal3D.renderer.domElement);

        // Create Atom Model
        const group = new THREE.Group();
        
        // Nucleus
        const nucleusGeom = new THREE.SphereGeometry(1, 32, 32);
        const nucleusMat = new THREE.MeshPhongMaterial({ 
            color: 0xffffff, 
            emissive: 0x00d2ff, 
            emissiveIntensity: 0.5 
        });
        const nucleus = new THREE.Mesh(nucleusGeom, nucleusMat);
        group.add(nucleus);

        // Electron Shells
        const shellCount = el.shells.length;
        el.shells.forEach((electronCount, i) => {
            const radius = 3 + i * 2;
            const ringGeom = new THREE.RingGeometry(radius - 0.05, radius + 0.05, 64);
            const ringMat = new THREE.MeshBasicMaterial({ color: 0x4facfe, side: THREE.DoubleSide, transparent: true, opacity: 0.2 });
            const ring = new THREE.Mesh(ringGeom, ringMat);
            ring.rotation.x = Math.PI / 2;
            group.add(ring);

            // Electrons
            for (let j = 0; j < electronCount; j++) {
                const eGeom = new THREE.SphereGeometry(0.2, 16, 16);
                const eMat = new THREE.MeshBasicMaterial({ color: 0x00f2fe });
                const electron = new THREE.Mesh(eGeom, eMat);
                
                const angle = (j / electronCount) * Math.PI * 2;
                electron.position.x = Math.cos(angle) * radius;
                electron.position.z = Math.sin(angle) * radius;
                
                group.add(electron);
            }
        });

        this.modal3D.scene.add(group);
        this.modal3D.element = group;

        const light = new THREE.PointLight(0xffffff, 1, 100);
        light.position.set(10, 10, 10);
        this.modal3D.scene.add(light);
        this.modal3D.scene.add(new THREE.AmbientLight(0x404040));

        this.modal3D.camera.position.z = 20;
    }

    setupEventListeners() {
        document.getElementById('element-search').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        document.querySelector('.close-modal').addEventListener('click', () => {
            document.getElementById('element-modal').classList.add('hidden');
        });

        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.handleSort(e.target.value);
        });

        document.getElementById('temp-slider').addEventListener('input', (e) => {
            const temp = e.target.value;
            document.getElementById('temp-value').textContent = temp;
            this.updateElementStates(temp);
        });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        // Quiz button placeholder
        document.getElementById('quiz-btn').addEventListener('click', () => {
            alert("Educational Quiz Mode coming soon in the next update!");
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Background particles
        if (this.particles) {
            this.particles.rotation.y += 0.001;
            this.particles.rotation.x += 0.0005;
        }

        this.renderer.render(this.scene, this.camera);

        // Modal 3D Atom
        if (this.modal3D.element && !document.getElementById('element-modal').classList.contains('hidden')) {
            this.modal3D.element.rotation.y += 0.01;
            this.modal3D.element.rotation.x += 0.005;
            this.modal3D.renderer.render(this.modal3D.scene, this.modal3D.camera);
        }
    }
}

// Initialize App
window.addEventListener('DOMContentLoaded', () => {
    new PeriodicTableApp();
});
