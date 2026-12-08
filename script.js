/* Logica del sito. I dati si modificano in config.js, non qui. */
(() => {
  const C = window.CONFIG || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const marchio = (C.marchioParte1 || "") + (C.marchioParte2 || "");
  const valori = {
    ...C,
    brandHtml: esc(C.marchioParte1) + "<b>" + esc(C.marchioParte2) + "</b>",
    whatsappLabel: C.whatsapp ? "+" + C.whatsapp : "",
    instagramLabel: C.instagram ? "@" + C.instagram : ""
  };

  // Riempie gli elementi con data-cfg
  document.querySelectorAll("[data-cfg]").forEach(el => {
    const k = el.dataset.cfg;
    if (k === "brandHtml") el.innerHTML = valori[k];
    else el.textContent = valori[k] ?? "";
  });
  document.title = marchio + " · Assistenza IT e siti web" + (C.citta ? " a " + C.citta : "");
  $("#anno").textContent = new Date().getFullYear();

  // Canali di contatto
  if (C.whatsapp) $("#link-wa").href = "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent("Ciao, ti scrivo dal sito " + marchio + " per un'informazione.");
  else $("#link-wa").remove();
  if (C.instagram) $("#link-ig").href = "https://instagram.com/" + C.instagram;
  else $("#link-ig").remove();
  if (C.emailLavoro) $("#link-mail").href = "mailto:" + C.emailLavoro;
  else $("#link-mail").remove();

  // Modulo di contatto → email tramite Web3Forms
  const form = $("#form"), esito = $("#esito"), btn = $("#invia");
  const mostra = (tipo, testo) => { esito.className = tipo; esito.textContent = testo; };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const fd = new FormData(form);
    if (fd.get("botcheck")) return; // trappola anti-spam
    const servizi = fd.getAll("servizi").join(", ") || "Non specificato";

    if (!C.web3formsKey || C.web3formsKey.startsWith("INSERISCI")) {
      mostra("err", "Modalità prova: il modulo funziona, ma in config.js manca ancora la chiave Web3Forms, quindi l'email non parte.");
      return;
    }

    btn.disabled = true; btn.textContent = "Invio in corso…";
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          access_key: C.web3formsKey,
          subject: "[" + marchio + "] Nuova richiesta: " + servizi,
          from_name: marchio + " – sito web",
          "Nome": fd.get("nome"),
          "Attività": fd.get("attivita") || "-",
          email: fd.get("email"),
          "Telefono": fd.get("telefono") || "-",
          "Servizi richiesti": servizi,
          "Messaggio": fd.get("messaggio")
        })
      });
      const json = await res.json();
      if (json.success) {
        mostra("ok", "Grazie! Ho ricevuto la tua richiesta e ti rispondo entro " + (C.tempoRisposta || "24 ore") + ".");
        form.reset();
      } else {
        mostra("err", "Invio non riuscito: " + (json.message || "riprova tra poco") + ". Puoi anche scrivermi direttamente.");
      }
    } catch {
      mostra("err", "Problema di connessione. Riprova o scrivimi direttamente via email.");
    } finally {
      btn.disabled = false; btn.textContent = "Invia richiesta";
    }
  });
})();
