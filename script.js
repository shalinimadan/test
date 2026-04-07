document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const subject = document.getElementById('subject').value;
            console.log(`Form submitted with name: ${name} and subject: ${subject}`);
            alert(`Thank you for your message about "${subject}", ${name}!`);
            contactForm.reset();
        });
    }
});
