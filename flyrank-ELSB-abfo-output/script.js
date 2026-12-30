// Sends the contact form without leaving the page.
const form = document.querySelector("#contact-form");
const button = form.querySelector("button");
const note = document.querySelector("#form-note");

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser from opening a new page

  // A message made only of spaces is still an empty message
  if (form.message.value.trim() === "") {
    note.textContent = "Please write a message first.";
    form.message.focus();
    return;
  }

  button.disabled = true; // prevents sending twice
  note.textContent = "Sending…";

  try {
    // Send what the visitor typed to Formspree, then wait for its answer
    const answer = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    if (!answer.ok) throw new Error("Formspree did not accept the message");

    form.reset();
    note.textContent = "Thank you! Your message was sent. I’ll reply by email.";
  } catch (error) {
    // What they typed stays in the form, so nothing is lost
    note.textContent = "Sorry, your message wasn’t sent. Please try again, or use the email link below.";
  }

  button.disabled = false;
});
