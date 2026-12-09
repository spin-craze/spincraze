const TEST_KEY = 'pk_test_e77659f8073f951ba8099fbdfaf217852ff97d2a';
const LIVE_KEY = 'pk_live_cf6f2959b28e87263fa8a9a11d84f470542513c7';
const PAYSTACK_KEY = LIVE_KEY || TEST_KEY;

const walletBalanceDisplay = document.getElementById('walletBalance');
const phoneShow = document.getElementById('phoneShow');
const payStatus = document.getElementById('payStatus');
const emailInput = document.getElementById('emailAddress');
const customAmountInput = document.getElementById('customAmount');
const payNowBtn = document.getElementById('payNowBtn');
const ghsBtn = document.getElementById('ghsBtn');
const nraBtn = document.getElementById('nraBtn');
const ghsGrid = document.getElementById('ghsGrid');
const nraGrid = document.getElementById('nraGrid');
const payCurrency = document.getElementById('payCurrency');
const payBalance = document.getElementById('payBalance');
const minText = document.getElementById('minText');

let currentCurrency = 'GHS';
let selectedAmount = 0;

function initializeZeroWallet() {
  if (localStorage.getItem('spin_wallet_funded') !== 'true') {
    localStorage.setItem('spin_wallet_funded', 'false');
    localStorage.setItem('spin_balance', '0');
  }
}

function getStoredBalance() {
  const value = Number(localStorage.getItem('spin_balance') || 0);
  if (localStorage.getItem('spin_wallet_funded') !== 'true') {
    initializeZeroWallet();
    return 0;
  }
  return Number.isFinite(value) ? value : 0;
}

function formatMoney(value, currency) {
  if (currency === 'NRA') return `NRA ${Number(value).toLocaleString()}`;
  return `GH₵ ${Number(value).toFixed(2)}`;
}

function renderBalance() {
  const wallet = getStoredBalance();
  if (walletBalanceDisplay) {
    walletBalanceDisplay.textContent = formatMoney(wallet, currentCurrency);
  }
  if (payBalance) {
    const displayValue = currentCurrency === 'NRA' ? wallet.toLocaleString() : wallet.toFixed(2);
    payBalance.textContent = currentCurrency === 'NRA' ? `NRA ${displayValue}` : `GH₵ ${displayValue}`;
  }
  if (payCurrency) payCurrency.textContent = currentCurrency;
}

function setCurrency(currency) {
  currentCurrency = currency;
  if (ghsBtn) ghsBtn.classList.toggle('active', currency === 'GHS');
  if (nraBtn) nraBtn.classList.toggle('active', currency === 'NRA');
  if (ghsGrid) ghsGrid.style.display = currency === 'GHS' ? 'grid' : 'none';
  if (nraGrid) nraGrid.style.display = currency === 'NRA' ? 'grid' : 'none';
  if (minText) minText.textContent = currency === 'GHS' ? 'Minimum: GH₵ 5' : 'Minimum: NRA 600';
  renderBalance();
}

function saveEmail(email) {
  if (email && email.includes('@')) localStorage.setItem('spin_email', email);
}

function getPhone() {
  return localStorage.getItem('spin_user') || 'Not set';
}

function getSafePhoneNumber() {
  const phone = getPhone();
  return phone === 'Not set' ? 'Paystack customer' : phone;
}

function loadUser() {
  const phone = getPhone();
  if (phoneShow) phoneShow.textContent = phone === 'Not set' ? 'Phone: Not set' : `Phone: ${phone}`;
  const savedEmail = localStorage.getItem('spin_email');
  if (emailInput && savedEmail) emailInput.value = savedEmail;
}

document.querySelectorAll('[data-amount]').forEach((button) => {
  button.addEventListener('click', () => {
    const amount = Number(button.dataset.amount || 0);
    selectedAmount = amount;
    if (customAmountInput) customAmountInput.value = '';
    document.querySelectorAll('.amount-btn').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    if (payStatus) payStatus.textContent = `Selected ${currentCurrency === 'GHS' ? 'GH₵ ' : 'NRA '}${amount.toLocaleString()} - ready to pay`;
  });
});

if (ghsBtn) ghsBtn.addEventListener('click', () => setCurrency('GHS'));
if (nraBtn) nraBtn.addEventListener('click', () => setCurrency('NRA'));

if (customAmountInput) {
  customAmountInput.addEventListener('input', () => {
    selectedAmount = 0;
    document.querySelectorAll('.amount-btn').forEach((button) => button.classList.remove('active'));
  });
}

function finalizeFunding(amount, phoneNumber) {
  const totalBalance = getStoredBalance();
  const addedAmount = currentCurrency === 'NRA' ? amount / 100 : amount;
  localStorage.setItem('spin_wallet_funded', 'true');
  localStorage.setItem('spin_balance', String(totalBalance + addedAmount));
  renderBalance();

  if (payStatus) {
    payStatus.textContent = `Payment successful. ${currentCurrency === 'GHS' ? 'GH₵ ' : 'NRA '}${Number(amount).toLocaleString()} was added to your wallet.`;
  }

  setTimeout(() => {
    window.location.href = 'spinpage.html';
  }, 1200);
}

function startPaystackPayment(amount, email, phoneNumber) {
  if (!PAYSTACK_KEY || PAYSTACK_KEY === 'pk_test_your_test_key_here') {
    if (payStatus) payStatus.textContent = 'The Paystack key is missing. Add your public key before continuing.';
    return;
  }

  if (!window.PaystackPop || typeof window.PaystackPop.setup !== 'function') {
    if (payStatus) payStatus.textContent = 'Paystack is still loading. Please refresh the page and try again.';
    return;
  }

  const paystackCurrency = currentCurrency === 'NRA' ? 'NGN' : 'GHS';
  const handler = PaystackPop.setup({
    key: PAYSTACK_KEY,
    email,
    amount: Math.round(amount * 100),
    currency: paystackCurrency,
    ref: `SPIN_${Date.now()}`,
    metadata: {
      custom_fields: [{ display_name: 'Phone', variable_name: 'phone', value: phoneNumber }]
    },
    callback: function() {
      finalizeFunding(amount, phoneNumber);
    },
    onClose: function() {
      if (payStatus) payStatus.textContent = 'Payment window closed. You can try again whenever you are ready.';
    }
  });

  handler.openIframe();
}

function payNow() {
  const email = (emailInput ? emailInput.value : '').trim();
  const phoneNumber = getSafePhoneNumber();
  const customAmount = Number(customAmountInput ? customAmountInput.value : 0);
  const amount = customAmount || selectedAmount;

  if (!email || !email.includes('@')) {
    if (payStatus) payStatus.textContent = 'Please enter a valid email address before paying.';
    return;
  }

  saveEmail(email);

  const minAmount = currentCurrency === 'GHS' ? 5 : 600;
  if (!amount || amount < minAmount) {
    if (payStatus) payStatus.textContent = `Minimum amount is ${currentCurrency === 'GHS' ? 'GH₵ 5' : 'NRA 600'}.`;
    return;
  }

  if (payStatus) {
    payStatus.textContent = 'Opening Paystack checkout...';
  }

  startPaystackPayment(amount, email, phoneNumber);
}

if (payNowBtn) payNowBtn.addEventListener('click', payNow);
if (phoneShow) {
  const savedPhone = getPhone();
  phoneShow.textContent = savedPhone === 'Not set' ? 'Phone: Not set' : `Phone: ${savedPhone}`;
}
if (emailInput) {
  const savedEmail = localStorage.getItem('spin_email');
  if (savedEmail) emailInput.value = savedEmail;
}

initializeZeroWallet();
loadUser();
setCurrency('GHS');
renderBalance();
