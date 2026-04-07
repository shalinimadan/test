document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const subject = document.getElementById('subject').value;
            const message = document.getElementById('message').value;

            console.log('Form Submission:', { name, email, subject, message });
            alert(`Thank you for your message, ${name}! I will get back to you soon regarding "${subject}".`);
            contactForm.reset();
        });
    }
});
