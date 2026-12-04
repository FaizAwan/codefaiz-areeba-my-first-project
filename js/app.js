// CodeFaiz demo app: navigation, prayer times, verse rotator, and form handling.

document.addEventListener("DOMContentLoaded", () => {
  // Footer year
  document.getElementById("year").textContent = new Date().getFullYear();

  // ---------- Mobile menu ----------
  const toggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  toggle.addEventListener("click", () => {
    const isOpen = !mobileMenu.classList.contains("hidden");
    mobileMenu.classList.toggle("hidden");
    mobileMenu.classList.toggle("flex");
    toggle.setAttribute("aria-expanded", String(!isOpen));
  });

  // Close the mobile menu when a link is clicked
  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
      mobileMenu.classList.remove("flex");
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  // ---------- Prayer times (demo: fixed offsets, not astronomical) ----------
  const cities = {
    0: { name: "Makkah", offset: 0 },
    1: { name: "Cairo", offset: 5 },
    2: { name: "Istanbul", offset: 10 },
    3: { name: "Karachi", offset: 15 },
    4: { name: "London", offset: 20 },
  };

  // Base times for Makkah (24h format)
  const baseTimes = {
    Fajr: [4, 50],
    Dhuhr: [12, 20],
    Asr: [15, 45],
    Maghrib: [18, 25],
    Isha: [19, 55],
  };

  function formatTime(hours, minutes) {
    const h = ((hours % 24) + 24) % 24;
    const period = h >= 12 ? "PM" : "AM";
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH}:${String(minutes).padStart(2, "0")} ${period}`;
  }

  function renderPrayerTimes(cityKey) {
    const offset = cities[cityKey].offset;
    const grid = document.getElementById("prayer-grid");
    grid.innerHTML = "";

    Object.entries(baseTimes).forEach(([name, [h, m]]) => {
      const total = h * 60 + m + offset;
      const adjH = Math.floor(total / 60);
      const adjM = total % 60;

      const card = document.createElement("div");
      card.className = "bg-emerald-50 rounded-xl p-5 shadow-sm";
      card.innerHTML = `
        <p class="text-sm uppercase tracking-wide text-emerald-700">${name}</p>
        <p class="text-xl font-bold text-emerald-900 mt-1">${formatTime(adjH, adjM)}</p>
      `;
      grid.appendChild(card);
    });
  }

  const citySelect = document.getElementById("city");
  citySelect.addEventListener("change", (e) => renderPrayerTimes(e.target.value));
  renderPrayerTimes(citySelect.value);

  // ---------- Verse of the day rotator ----------
  const verses = [
    {
      arabic: "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
      translation: "Indeed, with hardship comes ease.",
      ref: "Surah Ash-Sharh 94:6",
    },
    {
      arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ",
      translation: "So remember Me; I will remember you.",
      ref: "Surah Al-Baqarah 2:152",
    },
    {
      arabic: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ",
      translation: "And whoever relies upon Allah, then He is sufficient for him.",
      ref: "Surah At-Talaq 65:3",
    },
    {
      arabic: "رَبِّ زِدْنِي عِلْمًا",
      translation: "My Lord, increase me in knowledge.",
      ref: "Surah Ta-Ha 20:114",
    },
  ];

  let verseIndex = Math.floor(Math.random() * verses.length);

  function showVerse(index) {
    const v = verses[index];
    document.getElementById("verse-arabic").textContent = v.arabic;
    document.getElementById("verse-translation").textContent = `"${v.translation}"`;
    document.getElementById("verse-ref").textContent = v.ref;
  }

  showVerse(verseIndex);

  document.getElementById("next-verse").addEventListener("click", () => {
    verseIndex = (verseIndex + 1) % verses.length;
    showVerse(verseIndex);
  });

  // ---------- Contact form ----------
  const form = document.getElementById("contact-form");
  const successMsg = document.getElementById("form-success");

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  function setFieldError(field, show) {
    const error = form.querySelector(`.error[data-for="${field.id}"]`);
    field.classList.toggle("invalid", show);
    if (error) error.classList.toggle("hidden", !show);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    successMsg.classList.add("hidden");

    const name = document.getElementById("name");
    const email = document.getElementById("email");
    const course = document.getElementById("course");
    const message = document.getElementById("message");

    const nameOk = name.value.trim().length > 0;
    const emailOk = isValidEmail(email.value.trim());

    setFieldError(name, !nameOk);
    setFieldError(email, !emailOk);

    if (!nameOk || !emailOk) return;

    // Save the request locally (demo storage; replace with a real API later)
    const requests = JSON.parse(localStorage.getItem("trialRequests") || "[]");
    requests.push({
      name: name.value.trim(),
      email: email.value.trim(),
      course: course.value,
      message: message.value.trim(),
      date: new Date().toISOString(),
    });
    localStorage.setItem("trialRequests", JSON.stringify(requests));

    successMsg.classList.remove("hidden");
    form.reset();
  });
});