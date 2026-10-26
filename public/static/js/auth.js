/* No OTP values enter browser storage, URLs, analytics, or logs. */
(function () {
  'use strict';

  document.querySelectorAll('form[data-password-policy]').forEach((form) => {
    const password = form.elements.password;
    const confirm = form.elements.confirm;
    function validate() {
      password.setCustomValidity('');
      confirm.setCustomValidity('');
      if (password.value && (!/[A-Za-z]/.test(password.value) || !/[0-9]/.test(password.value))) {
        password.setCustomValidity('Use both letters and numbers.');
      }
      if (confirm.value && password.value !== confirm.value) {
        confirm.setCustomValidity('The two passwords do not match.');
      }
    }
    password.addEventListener('input', validate);
    confirm.addEventListener('input', validate);
    window.addEventListener('pageshow', validate);
  });

  function tick() {
    const now = Date.now() / 1000;
    document.querySelectorAll('[data-otp-expires]').forEach((el) => {
      const seconds = Math.max(0, Math.ceil(Number(el.dataset.otpExpires) - now));
      el.textContent = seconds ? 'Code expires in ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
        : 'This code has expired. Request a new one below.';
    });
    document.querySelectorAll('[data-resend-at]').forEach((btn) => {
      if (btn.form.dataset.submitting) return;
      const seconds = Math.max(0, Math.ceil(Number(btn.dataset.resendAt) - now));
      btn.disabled = seconds > 0;
      btn.textContent = seconds ? 'Resend OTP in ' + seconds + 's' : 'Resend OTP';
    });
  }
  tick();
  window.addEventListener('pageshow', tick);
  if (document.querySelector('[data-otp-expires]')) window.setInterval(tick, 1000);
})();
