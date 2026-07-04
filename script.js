// CORE INTEGRATED WEATHER STATE JSON MATRIX
// NOTE: Change values here to verify app responsiveness & dynamic particles!
let weatherData = {
    city: "San Francisco",
    country: "United States",
    lat: 37.7749,
    lon: -122.4194,
    current: {
        tempC: 28, // Try >25 for fire FX, <5 for freezing FX, or mid-ranges for the light orb
        tempF: 82,
        condition: "Hot & Sunny",
        icon: "sun",
        humidity: 42,
        windKmh: 18.2,
        feelsLikeC: 30,
        feelsLikeF: 86
    },
    forecast: [
        { day: "Mon", tempC: 28, tempF: 82, icon: "sun", status: "Sunny" },
        { day: "Tue", tempC: 19, tempF: 66, icon: "cloud-rain", status: "Rainy" },
        { day: "Wed", tempC: 3,  tempF: 37, icon: "snowflake", status: "Snowy" },
        { day: "Thu", tempC: 21, tempF: 70, icon: "cloud-sun", status: "Partly Cloudy" },
        { day: "Fri", tempC: 24, tempF: 75, icon: "sun", status: "Sunny" },
        { day: "Sat", tempC: 26, tempF: 79, icon: "zap", status: "Clear" },
        { day: "Sun", tempC: 20, tempF: 68, icon: "cloud", status: "Overcast" }
    ]
};

let currentUnit = 'C';
let isAiOpen = false;
let canvas, ctx, animationFrameId;
let particles = [];

// App Launch Hook
document.addEventListener("DOMContentLoaded", () => {

    navigator.geolocation.getCurrentPosition(loadLocation);

    lucide.createIcons();
    initSplashSequence();
    renderForecast();
    initAiInteractivity();
    initWeatherFX();

});

async function loadLocation(position) {

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

   const data = await getWeather(latitude, longitude);
   const location = await getLocationName(latitude, longitude);

   console.log(data);
   console.log(location);

   weatherData.city = location.address.city || location.address.town || location.address.village;
   weatherData.country = location.address.country;
   document.getElementById("city-name").innerText = weatherData.city;
   document.getElementById("country-name").innerText = weatherData.country;



    // Update the weather data
    weatherData.current.tempC = Math.round(data.current.temperature_2m);
    weatherData.current.humidity = data.current.relative_humidity_2m;
    weatherData.current.windKmh = Math.round(data.current.wind_speed_10m);

    weatherData.lat = latitude;
    weatherData.lon = longitude;

    // Update the UI
    document.getElementById("main-temp").innerText = weatherData.current.tempC;
    document.getElementById("humidity-val").innerText = weatherData.current.humidity + "%";
    document.getElementById("wind-speed").innerText = weatherData.current.windKmh + " km/h";
    document.getElementById("weather-condition").innerText = "Live Weather";

    renderForecast();

    cancelAnimationFrame(animationFrameId);
    initWeatherFX();
}

// Intro Splash Animations
function initSplashSequence() {
    const tl = gsap.timeline({ onComplete: () => document.getElementById('splash-screen').remove() });
    tl.to("#splash-logo", { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "back.out(1.5)" })
      .to("#splash-subtitle", { opacity: 1, y: 0, duration: 0.4 }, "-=0.4")
      .to("#splash-screen", { opacity: 0, duration: 0.6, ease: "power2.inOut" }, "+=0.5")
      .to("#app-container", { opacity: 1, scale: 1, y: 0, duration: 1.2, ease: "power4.out" }, "-=0.2");
}

// Render Extended Forecast Array 
function renderForecast() {
    const container = document.getElementById('forecast-list');
    container.innerHTML = '';
    weatherData.forecast.forEach((f) => {
        const displayTemp = currentUnit === 'C' ? `${f.tempC}°C` : `${f.tempF}°F`;
        const item = document.createElement('div');
        item.className = "glass flex items-center justify-between p-3 rounded-xl border border-white/5 hover:bg-white/5 transition duration-300";
        item.innerHTML = `
            <span class="font-bold text-xs text-slate-300 w-12">${f.day}</span>
            <div class="flex items-center gap-2 flex-1 text-xs text-slate-400">
                <i data-lucide="${f.icon}" class="w-4 h-4 text-blue-400"></i>
                <span>${f.status}</span>
            </div>
            <span class="font-extrabold text-xs text-white">${displayTemp}</span>
        `;
        container.appendChild(item);
    });
    lucide.createIcons();
}

// C / F Metric Core Switcher
function toggleUnit(unit) {
    if (currentUnit === unit) return;
    currentUnit = unit;
    document.querySelectorAll('.unit-toggle').forEach(b => b.classList.remove('active'));
    document.getElementById(`unit-${unit.toLowerCase()}`).classList.add('active');

    gsap.to(["#main-temp", "#feels-like-temp"], {
        opacity: 0, scale: 0.9, duration: 0.15, onComplete: () => {
            document.getElementById('main-temp').innerText = currentUnit === 'C' ? weatherData.current.tempC : weatherData.current.tempF;
            document.getElementById('main-unit').innerText = `°${currentUnit}`;
            document.getElementById('feels-like-temp').innerText = currentUnit === 'C' ? weatherData.current.feelsLikeC : weatherData.current.feelsLikeF;
            renderForecast();
            gsap.to(["#main-temp", "#feels-like-temp"], { opacity: 1, scale: 1, duration: 0.25 });
        }
    });
}

// Render WebGL Globe 
function init3DGlobe() {
    const container = document.getElementById('globe-container');
    const globeInstance = Globe()(container)
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-dark.jpg')
        .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
        .backgroundColor('rgba(0,0,0,0)').showAtmosphere(true).atmosphereColor('#3b82f6').atmosphereMaxAltitude(0.2);

    globeInstance.width(container.offsetWidth).height(container.offsetHeight);
    globeInstance.pointOfView({ lat: weatherData.lat, lng: weatherData.lon, alt: 1.7 }, 1000);
    globeInstance.ringsData([{ lat: weatherData.lat, lng: weatherData.lon, size: 15, color: '#38bdf8' }])
        .ringColor(() => d => d.color).ringMaxRadius(() => d => d.size).ringPropagationSpeed(3).ringRepeatNum(2);
    globeInstance.controls().autoRotate = true;
    globeInstance.controls().autoRotateSpeed = 0.5;
    globeInstance.controls().enableZoom = false;
}

// Procedural Canvas Background Particle Weather FX Engine
function initWeatherFX() {
    canvas = document.getElementById('weather-fx-canvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const temp = weatherData.current.tempC;
    const cond = weatherData.current.condition.toLowerCase();
    let mode = 'good';

    if (temp >= 25) mode = 'fire';
    else if (temp <= 5) mode = 'freezing';
    else if (cond.includes('rain')) mode = 'rain';
    else if (cond.includes('snow')) mode = 'snow';

    applyVisualModifiers(mode);
    createParticleSystem(mode);
    animateParticles(mode);
}

function resizeCanvas() {
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = canvas.parentElement.offsetHeight;
}

function applyVisualModifiers(mode) {
    const digit = document.getElementById('main-temp');
    digit.classList.remove('glow-fire', 'glow-freezing', 'shiver-effect');
    
    if(mode === 'fire') digit.classList.add('glow-fire');
    if(mode === 'freezing') digit.classList.add('glow-freezing', 'shiver-effect');
}

function createParticleSystem(mode) {
    particles = [];
    let count = mode === 'rain' ? 120 : mode === 'good' ? 1 : 60;
    
    for(let i=0; i<count; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 1,
            vy: mode === 'fire' ? -Math.random() * 2 - 1 : mode === 'rain' ? Math.random() * 8 + 4 : Math.random() * 1 + 0.5,
            radius: mode === 'fire' ? Math.random() * 8 + 4 : Math.random() * 3 + 1,
            alpha: Math.random() * 0.5 + 0.2,
            angle: Math.random() * Math.PI * 2,
            spinSpeed: (Math.random() - 0.5) * 0.02
        });
    }
}

function animateParticles(mode) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (mode === 'fire') {
        particles.forEach(p => {
            p.y += p.vy; p.x += p.vx; p.alpha -= 0.005;
            if(p.alpha <= 0 || p.y < 0) { p.y = canvas.height * 0.75 + Math.random()*50; p.x = canvas.width*0.35 + Math.random() * (canvas.width * 0.3); p.alpha = 0.6; }
            ctx.beginPath(); ctx.fillStyle = `rgba(239, ${80 + Math.random()*80}, 40, ${p.alpha})`;
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI*2); ctx.fill();
        });
    } 
    else if (mode === 'freezing') {
        particles.forEach(p => {
            p.y += p.vy; p.x += Math.sin(p.y/30) * 0.5;
            if(p.y > canvas.height) { p.y = 0; p.x = Math.random() * canvas.width; }
            ctx.beginPath(); ctx.fillStyle = `rgba(186, 230, 253, ${p.alpha})`;
            ctx.arc(p.x, p.y, p.radius + 1, 0, Math.PI*2); ctx.fill();
        });
    }
    else if (mode === 'rain') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)'; ctx.lineWidth = 1.5;
        particles.forEach(p => {
            p.y += p.vy; p.x += p.vx;
            if(p.y > canvas.height) { p.y = -20; p.x = Math.random() * canvas.width; }
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 1, p.y + 15); ctx.stroke();
        });
    }
    else if (mode === 'snow') {
        particles.forEach(p => {
            p.y += p.vy; p.x += Math.sin(p.y / 20) * 0.5;
            if (p.y > canvas.height) { p.y = -10; p.x = Math.random() * canvas.width; }
            ctx.beginPath(); ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
            ctx.arc(p.x, p.y, p.radius + 1, 0, Math.PI * 2); ctx.fill();
        });
    }
    else if (mode === 'good') {
        let p = particles[0];
        p.angle += 0.004;
        let cx = canvas.width / 2;
        let cy = canvas.height / 2;
        let ox = cx + Math.sin(p.angle) * 30;
        let oy = cy + Math.cos(p.angle) * 15;
        
        let grad = ctx.createRadialGradient(ox, oy, 5, ox, oy, 140);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
        grad.addColorStop(0.5, 'rgba(239, 68, 68, 0.08)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(ox, oy, 150, 0, Math.PI*2); ctx.fill();
    }

    animationFrameId = requestAnimationFrame(() => animateParticles(mode));
}

// AI Component Sheet Sheet Toggles & Chat Mechanics
function initAiInteractivity() {
    const header = document.getElementById('ai-header');
    const sheet = document.getElementById('ai-sheet');
    const chevron = document.getElementById('ai-chevron');

    header.addEventListener('click', () => {
        isAiOpen = !isAiOpen;
        if(isAiOpen) { sheet.style.height = '340px'; chevron.style.transform = 'rotate(180deg)'; }
        else { sheet.style.height = '150px'; chevron.style.transform = 'rotate(0deg)'; }
    });

    document.getElementById('ai-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('ai-input');
        if (!input.value.trim()) return;
        askAI(input.value);
        input.value = '';
    });
}

function askAI(promptText) {
    const chatLog = document.getElementById('chat-messages');
    if(!isAiOpen) {
        document.getElementById('ai-sheet').style.height = '340px';
        document.getElementById('ai-chevron').style.transform = 'rotate(180deg)';
        isAiOpen = true;
    }

    const userMsg = document.createElement('div');
    userMsg.className = "bg-white/5 border border-white/5 p-2.5 rounded-xl text-slate-300 ml-6 text-right";
    userMsg.innerText = promptText;
    chatLog.appendChild(userMsg);
    chatLog.scrollTop = chatLog.scrollHeight;

    let response = `Analyzing structural trends for ${weatherData.city}. Conditions remain balanced.`;
    const lower = promptText.toLowerCase();

    if (lower.includes('umbrella') || lower.includes('rain')) {
        response = "Data implies active precipitation models across the timeline. Pack an umbrella to verify safety.";
    } else if (lower.includes('run') || lower.includes('outdoor')) {
        response = `Thermal balances suggest peak conditions are stable at standard velocity thresholds.`;
    }

    setTimeout(() => {
        const aiMsg = document.createElement('div');
        aiMsg.className = "bg-purple-500/10 border border-purple-500/10 p-2.5 rounded-xl text-slate-300 mr-6 transform scale-95 opacity-0";
        aiMsg.innerText = response;
        chatLog.appendChild(aiMsg);
        gsap.to(aiMsg, { scale: 1, opacity: 1, duration: 0.3 });
        chatLog.scrollTop = chatLog.scrollHeight;
        document.getElementById('ai-status').innerText = `"${response}"`;
    }, 500);
}