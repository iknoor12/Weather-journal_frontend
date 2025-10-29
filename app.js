// ===== Configuration =====
// IMPORTANT: Get your FREE API key from: https://openweathermap.org/api
// 1. Sign up at https://openweathermap.org/home/sign_up
// 2. Verify your email
// 3. Go to https://home.openweathermap.org/api_keys
// 4. Copy your API key and paste it below
// NOTE: New API keys can take 10 minutes to 2 hours to activate!
const API_KEY = 'cd4b9ab0579860349ae8593cdf47ac94'; // Replace with your actual API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';
// const BACKEND_URL = 'http://localhost:3000';
const BACKEND_URL = "https://weather-journal-backend-41lc.onrender.com";

// ===== DOM Elements =====
const cityInput = document.getElementById('cityInput');
const generateBtn = document.getElementById('generateBtn');
const errorMessage = document.getElementById('errorMessage');
const loadingSpinner = document.getElementById('loadingSpinner');

// Current Weather Elements
const currentWeatherSection = document.getElementById('currentWeatherSection');
const currentCity = document.getElementById('currentCity');
const currentDate = document.getElementById('currentDate');
const currentTemp = document.getElementById('currentTemp');
const currentDescription = document.getElementById('currentDescription');
const currentWind = document.getElementById('currentWind');
const currentHumidity = document.getElementById('currentHumidity');

// Forecast Elements
const forecastSection = document.getElementById('forecastSection');
const forecastContainer = document.getElementById('forecastContainer');

// Journal Elements
const journalContainer = document.getElementById('journalContainer');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// ===== Event Listeners =====
generateBtn.addEventListener('click', handleGenerateWeather);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleGenerateWeather();
    }
});
clearHistoryBtn.addEventListener('click', handleClearHistory);

// ===== Initialize App =====
window.addEventListener('DOMContentLoaded', () => {
    loadJournalHistory();
});

// ===== Main Function: Generate Weather =====
async function handleGenerateWeather() {
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    if (API_KEY === 'YOUR_API_KEY_HERE') {
        showError('Please add your OpenWeatherMap API key in app.js');
        return;
    }

    clearError();
    showLoading(true);

    try {
        // Fetch current weather and forecast in parallel
        const [currentWeatherData, forecastData] = await Promise.all([
            fetchCurrentWeather(city),
            fetchForecast(city)
        ]);

        // Display current weather
        displayCurrentWeather(currentWeatherData);

        // Display 5-day forecast
        displayForecast(forecastData);

        // Save to backend
        await saveWeatherEntry(currentWeatherData);

        // Reload journal history
        await loadJournalHistory();

        // Clear input
        cityInput.value = '';

    } catch (error) {
        showError(error.message || 'Failed to fetch weather data. Please try again.');
        console.error('Error:', error);
    } finally {
        showLoading(false);
    }
}

// ===== API Functions =====

// Fetch current weather from OpenWeatherMap
async function fetchCurrentWeather(city) {
    const url = `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Invalid API key! Please get a valid API key from https://openweathermap.org/api and update app.js. New keys can take up to 2 hours to activate.');
        }
        if (response.status === 404) {
            throw new Error('City not found. Please check the spelling and try again.');
        }
        throw new Error('Failed to fetch weather data. Please try again later.');
    }

    return await response.json();
}

// Fetch 5-day forecast from OpenWeatherMap
async function fetchForecast(city) {
    const url = `${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=metric`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Invalid API key for forecast data!');
        }
        throw new Error('Failed to fetch forecast data');
    }

    return await response.json();
}

// Save weather entry to backend
async function saveWeatherEntry(weatherData) {
    const entry = {
        city: weatherData.name,
        temperature: Math.round(weatherData.main.temp),
        description: weatherData.weather[0].description,
        wind: weatherData.wind.speed,
        humidity: weatherData.main.humidity,
        date: new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }),
        timestamp: new Date().toISOString()
    };

    const response = await fetch(`${BACKEND_URL}/addWeather`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(entry)
    });

    if (!response.ok) {
        throw new Error('Failed to save weather entry');
    }

    return await response.json();
}

// Load journal history from backend
async function loadJournalHistory() {
    try {
        const response = await fetch(`${BACKEND_URL}/weather`);
        
        if (!response.ok) {
            throw new Error('Failed to load journal history');
        }

        const journalData = await response.json();
        displayJournalHistory(journalData);

    } catch (error) {
        console.error('Error loading journal:', error);
        journalContainer.innerHTML = '<p class="empty-message">Unable to load journal history. Make sure the backend server is running.</p>';
    }
}

// Clear all journal history
async function handleClearHistory() {
    if (!confirm('Are you sure you want to clear all weather journal entries? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/weather`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to clear history');
        }

        await loadJournalHistory();
        showSuccess('Journal history cleared successfully!');

    } catch (error) {
        showError('Failed to clear history. Please try again.');
        console.error('Error:', error);
    }
}

// ===== Display Functions =====

// Display current weather
function displayCurrentWeather(data) {
    currentCity.textContent = data.name;
    currentDate.textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    currentTemp.textContent = Math.round(data.main.temp);
    currentDescription.textContent = data.weather[0].description;
    currentWind.textContent = `Wind: ${data.wind.speed} m/s`;
    currentHumidity.textContent = `Humidity: ${data.main.humidity}%`;

    // Show the section with animation
    currentWeatherSection.classList.remove('hidden');
}

// Display 5-day forecast
function displayForecast(data) {
    forecastContainer.innerHTML = '';

    // Get one forecast per day (at 12:00 PM)
    const dailyForecasts = data.list.filter(item => 
        item.dt_txt.includes('12:00:00')
    ).slice(0, 5);

    dailyForecasts.forEach(forecast => {
        const date = new Date(forecast.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const monthDay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        const forecastCard = document.createElement('div');
        forecastCard.className = 'forecast-card';
        forecastCard.innerHTML = `
            <p class="forecast-date">${dayName}<br>${monthDay}</p>
            <i class="fas ${getWeatherIcon(forecast.weather[0].main)} forecast-icon"></i>
            <p class="forecast-temp">${Math.round(forecast.main.temp)}°C</p>
            <p class="forecast-description">${forecast.weather[0].description}</p>
        `;

        forecastContainer.appendChild(forecastCard);
    });

    forecastSection.classList.remove('hidden');
}

// Display journal history
function displayJournalHistory(journalData) {
    if (!journalData || journalData.length === 0) {
        journalContainer.innerHTML = '<p class="empty-message">No weather entries yet. Search for a city to start your journal!</p>';
        return;
    }

    journalContainer.innerHTML = '';

    journalData.forEach((entry, index) => {
        const journalCard = document.createElement('div');
        journalCard.className = 'journal-card';
        journalCard.style.animationDelay = `${index * 0.05}s`;
        journalCard.innerHTML = `
            <div class="journal-header-info">
                <h3 class="journal-city">${entry.city}</h3>
                <span class="journal-date">${entry.date}</span>
            </div>
            <div class="journal-details">
                <div class="journal-detail">
                    <i class="fas fa-temperature-high"></i>
                    <span>${entry.temperature}°C</span>
                </div>
                <div class="journal-detail">
                    <i class="fas fa-cloud"></i>
                    <span>${entry.description}</span>
                </div>
                <div class="journal-detail">
                    <i class="fas fa-wind"></i>
                    <span>${entry.wind} m/s</span>
                </div>
                <div class="journal-detail">
                    <i class="fas fa-droplet"></i>
                    <span>${entry.humidity}%</span>
                </div>
            </div>
        `;

        journalContainer.appendChild(journalCard);
    });
}

// ===== Helper Functions =====

// Get weather icon based on condition
function getWeatherIcon(weatherMain) {
    const icons = {
        'Clear': 'fa-sun',
        'Clouds': 'fa-cloud',
        'Rain': 'fa-cloud-rain',
        'Drizzle': 'fa-cloud-rain',
        'Thunderstorm': 'fa-cloud-bolt',
        'Snow': 'fa-snowflake',
        'Mist': 'fa-smog',
        'Smoke': 'fa-smog',
        'Haze': 'fa-smog',
        'Dust': 'fa-smog',
        'Fog': 'fa-smog',
        'Sand': 'fa-smog',
        'Ash': 'fa-smog',
        'Squall': 'fa-wind',
        'Tornado': 'fa-tornado'
    };

    return icons[weatherMain] || 'fa-cloud';
}

// Show loading spinner
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.remove('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
    }
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    setTimeout(() => {
        clearError();
    }, 5000);
}

// Clear error message
function clearError() {
    errorMessage.textContent = '';
    errorMessage.style.display = 'none';
}

// Show success message
function showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message';
    successDiv.style.color = '#27ae60';
    successDiv.textContent = message;
    errorMessage.parentNode.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}
