// Acervo Fronchetti — senha (password gate)
// Isto NÃO é segurança real: é apenas um portão para visitantes casuais.
// Para trocar a senha, gere o SHA-256 da nova senha e substitua o valor abaixo.
const PASSWORD_HASH = "227bb4cf62d51d24726baa2a6d18dff563340de66cc698f8b3b0193878d77a03";
const SESSION_KEY = "acervo-fronchetti-auth";

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function isAuthenticated() {
  try { return sessionStorage.getItem(SESSION_KEY) === PASSWORD_HASH; }
  catch (e) { return false; }
}

function setAuthenticated() {
  try { sessionStorage.setItem(SESSION_KEY, PASSWORD_HASH); } catch (e) {}
}

function logout() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  window.location.href = "index.html";
}

// Chamado no topo das páginas protegidas
function requireAuth() {
  if (!isAuthenticated()) window.location.replace("index.html");
}

async function checkPassword(input) {
  const hash = await sha256(input.trim().toLowerCase());
  return hash === PASSWORD_HASH;
}
