document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const subject = document.getElementById('subject').value;
            alert(`Thank you for your message, ${name}! We have received your inquiry regarding "${subject}".`);
            contactForm.reset();
        });
    }
});
