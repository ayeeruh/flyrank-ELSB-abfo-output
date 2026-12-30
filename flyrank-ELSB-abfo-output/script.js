// Sends the contact form without leaving the page.
const form = document.querySelector("#contact-form");
const button = form.querySelector("button");
const note = document.querySelector("#form-note");
const nameBox = document.querySelector("#name");
const emailBox = document.querySelector("#email");
const messageBox = document.querySelector("#message");

form.noValidate = true; // this script checks the boxes itself, so every browser shows the same messages

// Marks one box and says what is wrong right under it. Empty text clears the mark.
function mark(box, text) {
  document.querySelector(`#${box.id}-error`).textContent = text;
  box.setAttribute("aria-invalid", text !== "");
}

// Checks all three boxes and returns the first one with a problem
function findProblem() {
  mark(nameBox, nameBox.value.trim() === "" ? "Please write your name." : "");
  mark(emailBox, emailBox.validity.valid ? "" : "Please write a full email address, like name@example.com.");
  mark(messageBox, messageBox.value.trim() === "" ? "Please write a message." : "");
  return form.querySelector('[aria-invalid="true"]');
}

// Remembers the last message that was sent, even after a reload, so the same one can't go out twice
let lastSent = "";
try { lastSent = sessionStorage.getItem("lastSent") || ""; } catch { /* storage is blocked: remember until reload */ }

function remember(message) {
  lastSent = message;
  try { sessionStorage.setItem("lastSent", message); } catch { /* same as above */ }
}

let sending = false;

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser from opening a new page

  if (sending) return; // a second tap while the first is still going out

  const problem = findProblem();
  if (problem) {
    note.textContent = "Not sent yet. Please fix the marked boxes.";
    problem.focus();
    return;
  }

  const typed = [nameBox, emailBox, messageBox].map((box) => box.value.trim()).join("\n");
  if (typed === lastSent) {
    note.textContent = "I already have this message, so it wasn’t sent again. I’ll reply by email.";
    return;
  }

  sending = true;
  button.disabled = true;
  note.textContent = "Sending…";

  // Stop waiting after 15 seconds, so a bad connection can't freeze the form
  const stopper = new AbortController();
  const timer = setTimeout(() => stopper.abort(), 15000);

  try {
    // Send what the visitor typed to Formspree, then wait for its answer
    const answer = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
      signal: stopper.signal,
    });
    if (answer.status === 422) { // Formspree says something typed is not valid
      note.textContent = "Not sent yet. Please fix the marked boxes.";
      mark(emailBox, "This address wasn’t accepted. Please check it.");
      emailBox.focus();
    } else if (!answer.ok) {
      throw new Error("Formspree did not accept the message");
    } else {
      remember(typed);
      form.reset();
      note.textContent = "Thank you! Your message was sent. I’ll reply by email.";
    }
  } catch (error) {
    // What they typed stays in the form, so nothing is lost
    note.textContent = stopper.signal.aborted
      ? "This is taking too long, so I can’t tell if your message was sent. Please check your connection and try again, or use the email link below."
      : "Sorry, your message wasn’t sent. Please try again, or use the email link below.";
  }

  clearTimeout(timer);
  sending = false;
  button.disabled = false;
});
