const CONFIG = {
    backendUrl: 'http://127.0.0.1:5000/traffic',
    pollInterval: 2000,
    vehicleSpeed: 0.002, // Progress per frame
    maxVehicles: 20
};

const state = {
    heavy: 0,
    car: 0,
    bike: 0,
    vehicles: [] // Array of active vehicle objects
};

// DOM Elements
const elements = {
    heavyCount: document.getElementById('count-heavy'),
    carCount: document.getElementById('count-car'),
    bikeCount: document.getElementById('count-bike'),
    heavyBar: document.getElementById('bar-heavy'),
    carBar: document.getElementById('bar-car'),
    bikeBar: document.getElementById('bar-bike'),
    vehicleLayer: document.getElementById('vehicle-layer'),
    roadPath: document.getElementById('road-path'),
    heavyAlert: document.getElementById('heavy-alert'),
    alertBg: document.getElementById('alert-bg'),
    logs: document.getElementById('logs'),
    connIndicator: document.getElementById('conn-indicator'),
    connStatus: document.getElementById('conn-status')
};

const pathLength = elements.roadPath.getTotalLength();

function addLog(msg) {
    const div = document.createElement('div');
    const time = new Date().toLocaleTimeString([], { hour12: false });
    div.textContent = `[${time}] ${msg}`;
    elements.logs.prepend(div);
    if (elements.logs.children.length > 10) elements.logs.lastChild.remove();
}

class Vehicle {
    constructor(type) {
        this.type = type;
        this.progress = 0; // 0 to 1
        this.id = Math.random().toString(36).substr(2, 9);
        this.element = this.createIcon();
        elements.vehicleLayer.appendChild(this.element);
    }

    createIcon() {
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "vehicle");
        
        let color = "var(--accent-color)";
        let emoji = "🚗";
        if(this.type === 'heavy') { color = "var(--heavy-color)"; emoji = "🚛"; }
        if(this.type === 'bike') { color = "var(--bike-color)"; emoji = "🏍️"; }

        g.style.color = color;

        // Simple Circle for now + text emoji
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("r", "12");
        circle.setAttribute("fill", color);
        circle.setAttribute("opacity", "0.8");
        
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.textContent = emoji;
        text.setAttribute("font-size", "14");
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("dy", "5");

        g.appendChild(circle);
        g.appendChild(text);
        return g;
    }

    update() {
        this.progress += CONFIG.vehicleSpeed * (0.8 + Math.random() * 0.4);
        if (this.progress >= 1) {
            this.destroy();
            return false;
        }

        const point = elements.roadPath.getPointAtLength(this.progress * pathLength);
        this.element.setAttribute("transform", `translate(${point.x}, ${point.y})`);
        return true;
    }

    destroy() {
        this.element.remove();
    }
}

async function fetchData() {
    try {
        const response = await fetch(CONFIG.backendUrl);
        const data = await response.json();
        
        updateUI(data);
        syncVehicles(data);

        elements.connIndicator.style.backgroundColor = "var(--bike-color)";
        elements.connStatus.textContent = "SYSTEM ONLINE";
    } catch (error) {
        console.error("Fetch error:", error);
        elements.connIndicator.style.backgroundColor = "var(--heavy-color)";
        elements.connStatus.textContent = "BACKEND DISCONNECTED";
    }
}

function updateUI(data) {
    elements.heavyCount.textContent = data.heavy || 0;
    elements.carCount.textContent = data.car || 0;
    elements.bikeCount.textContent = data.bike || 0;

    // Estimate bars (assuming max 10 for scale)
    elements.heavyBar.style.width = Math.min((data.heavy || 0) * 10, 100) + '%';
    elements.carBar.style.width = Math.min((data.car || 0) * 10, 100) + '%';
    elements.bikeBar.style.width = Math.min((data.bike || 0) * 10, 100) + '%';

    // Alert Logic
    if (data.heavy > 0) {
        elements.heavyAlert.style.display = 'block';
        elements.alertBg.classList.add('alert-active');
    } else {
        elements.heavyAlert.style.display = 'none';
        elements.alertBg.classList.remove('alert-active');
    }
}

function syncVehicles(data) {
    // If vehicle count from AI is higher than our active vehicles, spawn new ones
    if (data.heavy > state.heavy) {
        for(let i=0; i < data.heavy - state.heavy; i++) {
            state.vehicles.push(new Vehicle('heavy'));
            addLog("Detection: Heavy Vehicle entered bend.");
        }
    }
    
    if (data.car > state.car) {
        for(let i=0; i < data.car - state.car; i++) {
            state.vehicles.push(new Vehicle('car'));
            addLog("Detection: Car entered bend.");
        }
    }

    if (data.bike > state.bike) {
        for(let i=0; i < data.bike - state.bike; i++) {
            state.vehicles.push(new Vehicle('bike'));
            addLog("Detection: Two-wheeler entered bend.");
        }
    }

    state.heavy = data.heavy || 0;
    state.car = data.car || 0;
    state.bike = data.bike || 0;
}

function animationLoop() {
    state.vehicles = state.vehicles.filter(v => v.update());
    requestAnimationFrame(animationLoop);
}

// Start polling and animation
setInterval(fetchData, CONFIG.pollInterval);
requestAnimationFrame(animationLoop);
addLog("Interface initialized. Monitoring traffic...");
