(() => {
  const form = document.querySelector("[data-register-form]");
  if (!form) return;
  const password = form.elements.password;
  const indicators = [...form.querySelectorAll("[data-register-rule]")].map(element => ({
    element, rule: element.dataset.registerRule, status: element.querySelector("[data-rule-status]"),
  }));

  function updateRequirements() {
    const value = password.value;
    const rules = {
      length: [...value].length >= password.minLength,
      letter: /[A-Za-z]/.test(value),
      number: /[0-9]/.test(value),
    };
    for (const { element, rule, status } of indicators) {
      const met = rules[rule];
      element.toggleAttribute("data-met", met);
      status.textContent = met ? "Met" : "Not met";
    }
  }

  password.addEventListener("input", updateRequirements);
  window.addEventListener("pageshow", updateRequirements);
  updateRequirements();
})();
