const form = document.getElementById('shorten-form');
const longUrlInput = document.getElementById('longUrl');
const customCodeInput = document.getElementById('customCode');
const resultSection = document.getElementById('result-section');
const shortUrlOutput = document.getElementById('shortUrlOutput');
const shortUrlAnchor = document.getElementById('shortUrlAnchor');
const copyBtn = document.getElementById('copyBtn');
const statsSection = document.getElementById('stats-section');
const statsCodeEl = document.getElementById('statsCode');
const statsLongUrlEl = document.getElementById('statsLongUrl');
const statsClicksEl = document.getElementById('statsClicks');
const refreshStatsBtn = document.getElementById('refreshStatsBtn');
const alertBox = document.getElementById('alertBox');

function showAlert(message, type = 'danger') {
  alertBox.className = `alert-modern alert-${type}`;
  alertBox.innerHTML = `
    <i class="alert-icon fas fa-${type === 'danger' ? 'exclamation-triangle' : 'check-circle'}"></i>
    <span>${message}</span>
  `;
  alertBox.classList.remove('d-none');
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    clearAlert();
  }, 5000);
}

function clearAlert() {
  alertBox.classList.add('d-none');
  alertBox.textContent = '';
}

const API_BASE = window.API_BASE_URL || '';
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const longUrl = longUrlInput.value.trim();
  const customCode = customCodeInput.value.trim();

  try {
    const res = await fetch(`${API_BASE}/api/shorten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ longUrl, customCode }),
    });

    const data = await res.json();
    if (!res.ok) {
      showAlert(data.error || 'Failed to shorten URL');
      return;
    }

    const { shortUrl, code, longUrl: normalizedLongUrl } = data;

    shortUrlOutput.value = shortUrl;
    shortUrlAnchor.href = shortUrl;
    shortUrlAnchor.textContent = shortUrl;
    resultSection.classList.remove('d-none');

    statsCodeEl.textContent = code;
    statsLongUrlEl.href = normalizedLongUrl;
    statsLongUrlEl.textContent = normalizedLongUrl;
    await refreshStats(code);
    statsSection.classList.remove('d-none');
    
    // Start auto-refreshing stats for this URL
    startStatsAutoRefresh(code);
  } catch (err) {
    console.error(err);
    showAlert('Network error. Please try again.');
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shortUrlOutput.value);
    copyBtn.innerHTML = `
      <i class="fas fa-check"></i>
      <span>Copied!</span>
    `;
    showAlert('URL copied to clipboard!', 'success');
    setTimeout(() => {
      copyBtn.innerHTML = `
        <i class="fas fa-copy"></i>
        <span>Copy</span>
      `;
    }, 1200);
  } catch (err) {
    showAlert('Failed to copy URL. Please try manually selecting and copying.', 'danger');
  }
});

refreshStatsBtn.addEventListener('click', async () => {
  const code = statsCodeEl.textContent;
  await refreshStats(code);
});

async function refreshStats(code) {
  try {
    const res = await fetch(`${API_BASE}/api/stats/${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!res.ok) {
      showAlert(data.error || 'Unable to fetch stats');
      return;
    }
    statsClicksEl.textContent = data.click_count;
    
    // Show a subtle animation when count updates
    if (data.click_count > 0) {
      statsClicksEl.style.transform = 'scale(1.1)';
      setTimeout(() => {
        statsClicksEl.style.transform = 'scale(1)';
      }, 200);
    }
  } catch (err) {
    console.error(err);
    showAlert('Network error while fetching stats.');
  }
}

// Auto-refresh stats every 5 seconds when stats section is visible
let statsInterval;
function startStatsAutoRefresh(code) {
  if (statsInterval) clearInterval(statsInterval);
  statsInterval = setInterval(() => {
    if (!statsSection.classList.contains('d-none')) {
      refreshStats(code);
    }
  }, 5000);
}

function stopStatsAutoRefresh() {
  if (statsInterval) {
    clearInterval(statsInterval);
    statsInterval = null;
  }
}