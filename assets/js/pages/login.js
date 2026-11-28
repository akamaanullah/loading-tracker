/* Login page - PHP later: POST to login.php, password_verify(), $_SESSION */
(function () {
  'use strict';
  var $ = App.$;
  DB.data; // make sure seed data exists
  if (App.user()) { location.replace('dashboard.html'); return; }
  App.showFlash();

  var form = $('#loginForm'), email = $('#email'), pw = $('#password');

  App.$$('.demo-acc').forEach(function (b) {
    b.onclick = function () { email.value = b.dataset.email; pw.value = 'demo123'; App.clearErrs(form); $('#loginBtn').focus(); App.toast('Demo account filled. Press <b>Sign in</b>.', 'info'); };
  });
  $('#pwToggle').onclick = function () { pw.type = pw.type === 'password' ? 'text' : 'password'; };
  $('#forgot').onclick = function (e) { e.preventDefault(); App.modal({ title: 'Forgot password', icon: 'key', body: '<p>Please ask your <b>Admin</b> to reset your password from <b>Users &amp; Roles</b>.</p><p class="muted small mt-sm">In the live system you can also get a reset link by email.</p>' }); };

  form.addEventListener('submit', function (e) {
    e.preventDefault(); App.clearErrs(form);
    var ok = true;
    if (!email.value.trim()) { App.setErr(email, 'Please enter your email.'); ok = false; }
    if (!pw.value) { App.setErr(pw, 'Please enter your password.'); ok = false; }
    if (!ok) return;
    var r = App.login(email.value, pw.value);
    if (!r.ok) { App.setErr(r.field === 'email' ? email : pw, r.msg); return; }
    App.flash('Welcome, <b>' + App.esc(r.user.name) + '</b>! You are signed in as ' + App.roleName(r.user.role) + '.', 'ok');
    location.href = 'dashboard.html';
  });
})();
