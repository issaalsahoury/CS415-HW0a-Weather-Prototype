const form = document.getElementById("weather-form");
const zipInput = document.getElementById("zip-code");
const weatherButton = document.getElementById("weather-button");
const resetButton = document.getElementById("reset-button");
const message = document.getElementById("message");
const result = document.getElementById("weather-result");

const locationName = document.getElementById("location-name");
const temperature = document.getElementById("temperature");
const condition = document.getElementById("condition");
const feelsLike = document.getElementById("feels-like");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const weatherIcon = document.getElementById("weather-icon");
const umbrellaStatus = document.getElementById("umbrella-status");
const umbrellaReason = document.getElementById("umbrella-reason");
const contextList = document.getElementById("context-list");

const weatherCodes = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Moderate drizzle", "🌦️"], 55: ["Dense drizzle", "🌧️"],
  56: ["Light freezing drizzle", "🌧️"], 57: ["Dense freezing drizzle", "🌧️"],
  61: ["Light rain", "🌧️"], 63: ["Moderate rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Light freezing rain", "🌧️"], 67: ["Heavy freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Moderate snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "❄️"], 80: ["Light rain showers", "🌦️"],
  81: ["Moderate rain showers", "🌧️"], 82: ["Violent rain showers", "⛈️"],
  85: ["Light snow showers", "🌨️"], 86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with light hail", "⛈️"],
  99: ["Thunderstorm with heavy hail", "⛈️"]
};

const umbrellaWeatherCodes = new Set([
  51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99
]);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const zip = zipInput.value.trim();
  clearMessage();
  result.hidden = true;

  if (!/^\d{5}$/.test(zip)) {
    showError("Please enter a valid 5-digit U.S. ZIP code.");
    zipInput.focus();
    return;
  }

  setLoading(true);

  try {
    const locationResponse = await fetch(`https://api.zippopotam.us/us/${zip}`);
    if (!locationResponse.ok) throw new Error("ZIP_NOT_FOUND");

    const locationData = await locationResponse.json();
    const place = locationData.places[0];
    const latitude = place.latitude;
    const longitude = place.longitude;

    const weatherUrl =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${encodeURIComponent(latitude)}` +
      `&longitude=${encodeURIComponent(longitude)}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&temperature_unit=fahrenheit" +
      "&wind_speed_unit=mph" +
      "&timezone=auto";

    const weatherResponse = await fetch(weatherUrl);
    if (!weatherResponse.ok) throw new Error("WEATHER_FAILED");

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    const codeInfo = weatherCodes[current.weather_code] || ["Current conditions", "🌡️"];

    locationName.textContent = `${place["place name"]}, ${place["state abbreviation"]}`;
    temperature.textContent = `${Math.round(current.temperature_2m)}°F`;
    condition.textContent = codeInfo[0];
    weatherIcon.textContent = codeInfo[1];
    feelsLike.textContent = `${Math.round(current.apparent_temperature)}°F`;
    humidity.textContent = `${current.relative_humidity_2m}%`;
    wind.textContent = `${Math.round(current.wind_speed_10m)} mph`;

    updateUmbrellaRecommendation(current.weather_code);
    updateWeatherContext(current);

    result.hidden = false;
    message.textContent = "";
  } catch (error) {
    if (error.message === "ZIP_NOT_FOUND") {
      showError("That ZIP code could not be found. Please try another.");
    } else {
      showError("Weather data could not be loaded right now. Please try again.");
    }
  } finally {
    setLoading(false);
  }
});

resetButton.addEventListener("click", () => {
  result.hidden = true;
  clearMessage();
  zipInput.value = "";
  zipInput.focus();
});

zipInput.addEventListener("input", () => {
  zipInput.value = zipInput.value.replace(/\D/g, "").slice(0, 5);
});

function updateUmbrellaRecommendation(weatherCode) {
  if (umbrellaWeatherCodes.has(weatherCode)) {
    umbrellaStatus.textContent = "Recommended";
    umbrellaReason.textContent =
      "Current conditions include rain, drizzle, or a thunderstorm.";
  } else {
    umbrellaStatus.textContent = "Not needed right now";
    umbrellaReason.textContent =
      "Current conditions do not indicate rain or drizzle.";
  }
}

function updateWeatherContext(current) {
  const messages = [];
  const actual = Math.round(current.temperature_2m);
  const apparent = Math.round(current.apparent_temperature);
  const difference = apparent - actual;

  if (difference >= 5) {
    messages.push("It feels noticeably warmer than the actual temperature.");
  } else if (difference <= -5) {
    messages.push("It feels noticeably cooler than the actual temperature.");
  } else {
    messages.push("The temperature feels close to the actual reading.");
  }

  const h = current.relative_humidity_2m;
  if (h >= 70) messages.push("Humidity is high.");
  else if (h >= 40) messages.push("Humidity is moderate.");
  else messages.push("Humidity is low.");

  const w = current.wind_speed_10m;
  if (w >= 20) messages.push("Winds are strong.");
  else if (w >= 10) messages.push("It is breezy.");
  else messages.push("Winds are light.");

  contextList.replaceChildren();
  for (const text of messages) {
    const item = document.createElement("li");
    item.textContent = text;
    contextList.appendChild(item);
  }
}

function setLoading(isLoading) {
  weatherButton.disabled = isLoading;
  weatherButton.textContent = isLoading ? "Loading..." : "Get Weather";
  if (isLoading) {
    message.classList.remove("error");
    message.textContent = "Retrieving current weather...";
  }
}

function showError(text) {
  message.classList.add("error");
  message.textContent = text;
}

function clearMessage() {
  message.classList.remove("error");
  message.textContent = "";
}
