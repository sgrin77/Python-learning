import { post } from "./api.js";

const $ = (id) => document.getElementById(id);

function onSubmit(id, action) {
  $(id).addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = e.currentTarget.querySelector("button");
    button.disabled = true;
    $("message").textContent = "";
    try {
      const { user } = await action();
      location.href = user === "parent" ? "parent.html" : "index.html";
    } catch (err) {
      if (err.message === "setup-needed") showSetup();
      else $("message").textContent = err.message;
      button.disabled = false;
    }
  });
}

function showSetup() {
  $("login-form").hidden = true;
  $("setup-form").hidden = false;
}

onSubmit("login-form", () =>
  post("login", { user: $("user").value, password: $("password").value })
);

onSubmit("setup-form", () =>
  post("setup", {
    code: $("setup-code").value.trim(),
    passwords: {
      parent: $("setup-parent").value,
      lucas: $("setup-lucas").value,
      ethan: $("setup-ethan").value,
    },
  })
);

const res = await fetch("/api/progress").catch(() => null);
if (location.hash === "#setup" || (res?.status === 401 && (await res.json()).error === "setup-needed")) {
  showSetup();
}
