const STORAGE_KEY = 'meeting-poll-responses';

const timeSlots = [
    'Monday, Aug 17 · 9:00 AM',
    'Monday, Aug 17 · 1:00 PM',
    'Tuesday, Aug 18 · 10:30 AM',
    'Wednesday, Aug 19 · 2:00 PM',
    'Thursday, Aug 20 · 11:00 AM'
];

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

const createSlotOption = (slot, index) => {
    const option = document.createElement('label');
    option.className = 'slot-option';
    option.innerHTML = `
        <input type="checkbox" name="availability" value="${slot}" id="slot-${index}">
        <span>${slot}</span>
    `;
    return option;
};

const renderSlotOptions = () => {
    const container = document.getElementById('slot-options');
    if (!container) return;

    container.innerHTML = '';
    timeSlots.forEach((slot, index) => container.appendChild(createSlotOption(slot, index)));
};

const getSlotCounts = (responses) => timeSlots.map((slot) => ({
    slot,
    count: responses.filter((response) => response.availability.includes(slot)).length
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
    bestSlot.textContent = leadingSlot ? leadingSlot.slot : 'No votes yet';
    bestSlotDetail.textContent = leadingSlot
        ? formatSelectionCount(leadingSlot.count)
        : 'Add availability to see a recommendation.';

    results.innerHTML = counts.map(({ slot, count }) => {
        const percent = responses.length ? Math.round((count / responses.length) * 100) : 0;
        return `
            <article class="result-row" aria-label="${slot}: ${formatSelectionCount(count)}">
                <div class="result-row__header">
                    <h3>${slot}</h3>
                    <span>${formatSelectionCount(count)}</span>
                </div>
                <div class="bar" aria-hidden="true"><span style="width: ${percent}%"></span></div>
            </article>
        `;
    }).join('');

    attendeeList.innerHTML = responses.length
        ? responses.map((response) => `<li><strong>${escapeHtml(response.name)}</strong><span>${response.availability.map(escapeHtml).join(', ')}</span></li>`).join('')
        : '<li class="empty-state">No responses yet. Be the first to add availability.</li>';
};

const resetForm = () => {
    const form = document.getElementById('poll-form');
    if (form) form.reset();
};

document.addEventListener('DOMContentLoaded', () => {
    renderSlotOptions();
    renderResults();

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
            const email = document.getElementById('email').value;
            const subject = document.getElementById('subject').value;
            const message = document.getElementById('message').value;

            console.log("Form Submitted:", { name, email, subject, message });
            alert(`Thank you for your message, ${name}!`);
            contactForm.reset();
        });
    }
});
