// Reads the emails the API sent, from Mailpit (the development mail catcher, CC-38).
// MAILPIT_URL: Mailpit's web address (default http://localhost:8025).
const MAILPIT_URL = process.env.MAILPIT_URL || 'http://localhost:8025';
const WAIT_MS = Number(process.env.E2E_WAIT_MS || 10000);

async function api(path) {
  const res = await fetch(`${MAILPIT_URL}/api/v1${path}`);
  if (!res.ok) throw new Error(`Mailpit answered ${res.status} for ${path}`);
  return res.json();
}

// The first link in the newest email to this address whose subject contains the words.
// Emails go out after the API has answered, so this polls until one arrives or time runs out.
async function linkFromEmail(to, subjectWords) {
  const end = Date.now() + WAIT_MS;
  for (;;) {
    const found = await api(`/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const message = found.messages.find((m) => m.Subject.includes(subjectWords));
    if (message) {
      const full = await api(`/message/${message.ID}`);
      const link = full.Text.match(/https?:\/\/\S+/);
      if (!link) throw new Error(`The email "${message.Subject}" has no link`);
      return link[0];
    }
    if (Date.now() > end) throw new Error(`No email "${subjectWords}" reached ${to}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

module.exports = { linkFromEmail };
