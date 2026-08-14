const STORAGE_KEY = 'meeting-poll-responses';
const TIMEZONE_KEY = 'meeting-poll-user-tz';

const timeSlots = [
    { id: 'slot-1', iso: '2026-08-17T09:00:00-04:00', defaultLabel: 'Monday, Aug 17 · 9:00 AM' },
    { id: 'slot-2', iso: '2026-08-17T13:00:00-04:00', defaultLabel: 'Monday, Aug 17 · 1:00 PM' },
    { id: 'slot-3', iso: '2026-08-18T10:30:00-04:00', defaultLabel: 'Tuesday, Aug 18 · 10:30 AM' },
    { id: 'slot-4', iso: '2026-08-19T14:00:00-04:00', defaultLabel: 'Wednesday, Aug 19 · 2:00 PM' },
    { id: 'slot-5', iso: '2026-08-20T11:00:00-04:00', defaultLabel: 'Thursday, Aug 20 · 11:00 AM' }
];

const usTimeZones = [
    { name: 'Eastern', zone: 'America/New_York', code: 'ET' },
    { name: 'Central', zone: 'America/Chicago', code: 'CT' },
    { name: 'Mountain', zone: 'America/Denver', code: 'MT' },
    { name: 'Pacific', zone: 'America/Los_Angeles', code: 'PT' },
    { name: 'Alaska', zone: 'America/Anchorage', code: 'AKT' },
    { name: 'Hawaii', zone: 'Pacific/Honolulu', code: 'HT' }
];

let userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';

const getStoredResponses = () => {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        return [];
    }
};

const saveResponses = (responses) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
};

const formatSelectionCount = (count) => `${count} ${count === 1 ? 'person' : 'people'} available`;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[char]));

const formatSlotTime = (isoString, timeZone, options = {}) => {
    try {
        const date = new Date(isoString);
        return new Intl.DateTimeFormat('en-US', {
            timeZone,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            timeZoneName: 'short',
            ...options
        }).format(date);
    } catch (e) {
        return isoString;
    }
};

const formatShortTime = (isoString, timeZone) => {
    try {
        const date = new Date(isoString);
        return new Intl.DateTimeFormat('en-US', {
            timeZone,
            hour: 'numeric',
            minute: '2-digit'
        }).format(date);
    } catch (e) {
        return '';
    }
};

const populateTimezoneSelector = () => {
    const tzSelect = document.getElementById('user-timezone');
    if (!tzSelect) return;

    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
    const savedTz = localStorage.getItem(TIMEZONE_KEY);
    if (savedTz) {
        userTimeZone = savedTz;
    } else {
        userTimeZone = detected;
    }

    const optionsList = [
        { label: `Detected (${detected})`, value: detected },
        ...usTimeZones.map((tz) => ({ label: `US ${tz.name} (${tz.code})`, value: tz.zone }))
    ];

    // Add current userTimeZone if not present in optionsList
    if (!optionsList.some((opt) => opt.value === userTimeZone)) {
        optionsList.push({ label: userTimeZone, value: userTimeZone });
    }

    tzSelect.innerHTML = optionsList.map((opt) => `
        <option value="${escapeHtml(opt.value)}" ${opt.value === userTimeZone ? 'selected' : ''}>
            ${escapeHtml(opt.label)}
        </option>
    `).join('');
};

const createSlotOption = (slot, index) => {
    const option = document.createElement('div');
    option.className = 'slot-option';

    const localFormatted = formatSlotTime(slot.iso, userTimeZone);

    const usTimesHtml = usTimeZones.map((tz) => {
        const timeFormatted = formatSlotTime(slot.iso, tz.zone);
        return `
            <div class="us-tz-item">
                <strong>${tz.code}:</strong> <span>${escapeHtml(timeFormatted)}</span>
            </div>
        `;
    }).join('');

    option.innerHTML = `
        <label class="slot-option-header" for="slot-${index}">
            <input type="checkbox" name="availability" value="${slot.id}" id="slot-${index}">
            <div class="slot-option-content">
                <span class="slot-time-primary">${escapeHtml(localFormatted)}</span>
                <span class="slot-time-secondary">Original slot: ${escapeHtml(slot.defaultLabel)}</span>
            </div>
        </label>
        <details class="us-tz-details">
            <summary>View all US timezones</summary>
            <div class="us-tz-grid">
                ${usTimesHtml}
            </div>
        </details>
    `;
    return option;
};

const renderSlotOptions = () => {
    const container = document.getElementById('slot-options');
    if (!container) return;

    // Save checked states if re-rendering due to timezone change
    const checkedValues = Array.from(container.querySelectorAll('input[name="availability"]:checked')).map((cb) => cb.value);

    container.innerHTML = '';
    timeSlots.forEach((slot, index) => {
        const optionElem = createSlotOption(slot, index);
        container.appendChild(optionElem);
        if (checkedValues.includes(slot.id)) {
            const cb = optionElem.querySelector('input');
            if (cb) cb.checked = true;
        }
    });
};

const getSlotCounts = (responses) => timeSlots.map((slot) => ({
    slot,
    count: responses.filter((response) => response.availability.includes(slot.id) || response.availability.includes(slot.defaultLabel)).length
}));

const renderResults = () => {
    const responses = getStoredResponses();
    const results = document.getElementById('results');
    const attendeeList = document.getElementById('attendee-list');
    const attendeeCount = document.getElementById('attendee-count');
    const slotCount = document.getElementById('slot-count');
    const bestSlot = document.getElementById('best-slot');
    const bestSlotDetail = document.getElementById('best-slot-detail');

    if (!results || !attendeeList) return;

    const counts = getSlotCounts(responses);
    const highestCount = Math.max(0, ...counts.map((item) => item.count));
    const leadingSlot = counts.find((item) => item.count === highestCount && item.count > 0);

    attendeeCount.textContent = responses.length;
    slotCount.textContent = timeSlots.length;
    bestSlot.textContent = leadingSlot ? formatSlotTime(leadingSlot.slot.iso, userTimeZone) : 'No votes yet';
    bestSlotDetail.textContent = leadingSlot
        ? formatSelectionCount(leadingSlot.count)
        : 'Add availability to see a recommendation.';

    results.innerHTML = counts.map(({ slot, count }) => {
        const percent = responses.length ? Math.round((count / responses.length) * 100) : 0;
        const formattedTime = formatSlotTime(slot.iso, userTimeZone);
        return `
            <article class="result-row" aria-label="${escapeHtml(formattedTime)}: ${formatSelectionCount(count)}">
                <div class="result-row__header">
                    <div>
                        <h3>${escapeHtml(formattedTime)}</h3>
                    </div>
                    <span>${formatSelectionCount(count)}</span>
                </div>
                <div class="bar" aria-hidden="true"><span style="width: ${percent}%"></span></div>
            </article>
        `;
    }).join('');

    attendeeList.innerHTML = responses.length
        ? responses.map((response) => {
            const formattedAvailability = response.availability.map((availId) => {
                const foundSlot = timeSlots.find((s) => s.id === availId || s.defaultLabel === availId);
                return foundSlot ? formatSlotTime(foundSlot.iso, userTimeZone) : availId;
            });
            return `<li><strong>${escapeHtml(response.name)}</strong><span>${formattedAvailability.map(escapeHtml).join(', ')}</span></li>`;
        }).join('')
        : '<li class="empty-state">No responses yet. Be the first to add availability.</li>';
};

const resetForm = () => {
    const form = document.getElementById('poll-form');
    if (form) form.reset();
};

document.addEventListener('DOMContentLoaded', () => {
    populateTimezoneSelector();
    renderSlotOptions();
    renderResults();

    const tzSelect = document.getElementById('user-timezone');
    if (tzSelect) {
        tzSelect.addEventListener('change', (e) => {
            userTimeZone = e.target.value;
            localStorage.setItem(TIMEZONE_KEY, userTimeZone);
            renderSlotOptions();
            renderResults();
        });
    }

    const pollForm = document.getElementById('poll-form');
    const clearForm = document.getElementById('clear-form');
    const resetPoll = document.getElementById('reset-poll');
    const formMessage = document.getElementById('form-message');

    if (pollForm) {
        pollForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const formData = new FormData(pollForm);
            const name = formData.get('attendee-name').trim();
            const availability = formData.getAll('availability');

            if (!name || availability.length === 0) {
                formMessage.textContent = 'Enter your name and choose at least one time slot.';
                return;
            }

            const responses = getStoredResponses().filter((response) => response.name.toLowerCase() !== name.toLowerCase());
            responses.push({ name, availability });
            saveResponses(responses);
            renderResults();
            resetForm();
            formMessage.textContent = `Saved availability for ${name}.`;
        });
    }

    if (clearForm) {
        clearForm.addEventListener('click', () => {
            resetForm();
            formMessage.textContent = 'Form cleared.';
        });
    }

    if (resetPoll) {
        resetPoll.addEventListener('click', () => {
            localStorage.removeItem(STORAGE_KEY);
            renderResults();
            formMessage.textContent = 'Poll responses reset.';
        });
    }

    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            alert(`Thank you for your message, ${name}!`);
            contactForm.reset();
        });
    }
});
