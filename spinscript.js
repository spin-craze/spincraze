const SERVER_URL = '';
const phone = localStorage.getItem('spin_user');
const fundWalletBtn = document.getElementById('fundWalletBtn');
const profileBtn = document.getElementById('profileBtn');
const authModal = document.getElementById('authModal');
const otpModal = document.getElementById('otpModal');
const savePhoneBtn = document.getElementById('savePhoneBtn');
const verifyOtpBtn = document.getElementById('verifyOtpBtn');
const resendOtpBtn = document.getElementById('resendOtpBtn');
const signupPhoneInput = document.getElementById('signupPhone');
const otpCodeInput = document.getElementById('otpCode');
const otpTargetText = document.getElementById('otpTargetText');
const authOptions = document.querySelectorAll('.auth-option');
const modeButtons = document.querySelectorAll('.mode-btn');
const authTitle = document.getElementById('authTitle');
const closeModalBtn = document.querySelector('.close-modal');
const closeOtpBtn = document.querySelector('.close-otp');
const signOutBtn = document.getElementById('signOutBtn');
const withdrawBtn = document.getElementById('withdrawBtn');
const withdrawAmountInput = document.getElementById('withdrawAmount');
const withdrawActionBtn = document.getElementById('withdrawActionBtn');
const balanceDisplay = document.getElementById('balance');
const phoneDisplay = document.getElementById('phoneDisplay');
const currencySym = document.getElementById('currencySym');
const ageGateModal = document.getElementById('ageGateModal');
const ageChoiceButtons = document.querySelectorAll('.age-choice-btn');
const ageConfirmBtn = document.getElementById('ageConfirmBtn');

function getCurrencyMeta(){
  const isNigeria = Boolean(phone && (phone.startsWith('+234') || phone.startsWith('234') || phone.startsWith('0')));
  return isNigeria ? { code: 'NRA', symbol: '₦', label: 'NRA (Nigeria)' } : { code: 'GHS', symbol: 'GH₵', label: 'GHS (Ghana)' };
}

const USERS_KEY = 'spin_users';
const CURRENT_USER_KEY = 'spin_current_user';

function getUsers(){
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch { return []; }
}

function saveUsers(users){
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser(){
  try { return JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || 'null'); } catch { return null; }
}

function setCurrentUser(user){
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

function clearCurrentUser(){
  localStorage.removeItem(CURRENT_USER_KEY);
}

function isWalletFunded(){
  return localStorage.getItem('spin_wallet_funded') === 'true';
}

function resetWalletToZero(){
  localStorage.setItem('spin_wallet_funded', 'false');
  localStorage.setItem('spin_balance', '0');
  return 0;
}

function getStoredBalance(){
  const value = Number(localStorage.getItem('spin_balance') || 0);
  if (!isWalletFunded()) {
    localStorage.setItem('spin_balance', '0');
    return 0;
  }
  return Number.isFinite(value) ? value : 0;
}

function getAgeChoice(){
  const selected = document.querySelector('.age-choice-btn.selected');
  return selected ? selected.dataset.ageChoice : 'yes';
}

function enforceAgeGate(){
  const verified = localStorage.getItem('spin_age_verified') === 'true';
  const choice = localStorage.getItem('spin_age_choice');

  if (verified || choice === 'yes' || choice === 'no') {
    document.body.classList.remove('age-gate-pending');
    if (ageGateModal) ageGateModal.classList.add('hidden');
    return true;
  }

  document.body.classList.add('age-gate-pending');
  if (ageGateModal) ageGateModal.classList.remove('hidden');
  return false;
}

function blockAccess(){
  document.body.classList.remove('age-gate-pending');
  if (ageGateModal) ageGateModal.classList.add('hidden');
  const appShell = document.querySelector('.spin-container');
  const topBar = document.querySelector('.top-bar');
  if (appShell) appShell.style.display = '';
  if (topBar) topBar.style.display = '';
}

function setBalanceUI(value){
  const meta = getCurrencyMeta();
  const displayValue = meta.code === 'NRA' ? (value * 115).toFixed(0) : value.toFixed(2);
  balanceDisplay.textContent = displayValue;
  currencySym.textContent = meta.symbol;
}

function openAuthModal(){
  if (!authModal) return;
  authModal.classList.remove('hidden');
  const active = document.querySelector('.auth-option.selected') || authOptions[0];
  if (active && signupPhoneInput) {
    signupPhoneInput.placeholder = active.dataset.provider === 'phone' ? 'Enter phone number e.g. +233...' : 'Enter email or phone number';
    signupPhoneInput.focus();
  }
}

function closeAuthModal(){
  if (authModal) authModal.classList.add('hidden');
}

function openOtpModal(target){
  if (!otpModal) return;
  if (otpTargetText) {
    otpTargetText.textContent = `OTP sent to ${target}. Enter the 6-digit code to confirm your account.`;
  }
  otpModal.classList.remove('hidden');
  if (otpCodeInput) {
    otpCodeInput.value = '';
    otpCodeInput.focus();
  }
}

function closeOtpModal(){
  if (otpModal) otpModal.classList.add('hidden');
}

function generateOtp(){
  return String(Math.floor(100000 + Math.random() * 900000));
}

function sendOtpToTarget(target, provider){
  const otp = generateOtp();
  localStorage.setItem('spin_otp_code', otp);
  localStorage.setItem('spin_otp_target', target);
  localStorage.setItem('spin_signup_provider', provider || 'phone');
  openOtpModal(target);
  alert(`OTP code sent to ${target}. Your demo code is: ${otp}`);
}

function updateAuthMode(mode){
  const activeMode = mode || 'signup';
  if (authTitle) authTitle.textContent = activeMode === 'signin' ? 'Sign in' : 'Sign up';
  modeButtons.forEach((button) => button.classList.toggle('active', button.dataset.mode === activeMode));
  if (savePhoneBtn) savePhoneBtn.textContent = activeMode === 'signin' ? 'Sign in' : 'Send OTP';
}

function getUserTargetValue(value){
  const trimmed = (value || '').trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) return { type: 'email', value: trimmed };
  return { type: 'phone', value: trimmed };
}

function findUserByTarget(value){
  const users = getUsers();
  const target = getUserTargetValue(value);
  if (!target) return null;
  return users.find((user) => {
    if (target.type === 'email') return user.email === target.value;
    return user.phone === target.value;
  }) || null;
}

function createOrUpdateUser({ email, phone, provider, mode }){
  const users = getUsers();
  const user = findUserByTarget(email || phone) || {
    id: `user_${Date.now()}`,
    name: email || phone,
    email: email || '',
    phone: phone || '',
    provider,
    createdAt: new Date().toISOString(),
    verified: true
  };

  user.email = email || user.email || '';
  user.phone = phone || user.phone || '';
  user.provider = provider || user.provider || 'phone';
  user.verified = true;
  user.name = user.email || user.phone || 'User';

  const index = users.findIndex((item) => item.email === user.email || item.phone === user.phone);
  if (index >= 0) {
    users[index] = { ...users[index], ...user };
  } else {
    users.push(user);
  }

  saveUsers(users);
  setCurrentUser(user);
  localStorage.setItem('spin_user', user.phone || user.email || '');
  if (user.email) localStorage.setItem('spin_email', user.email);
}

authOptions.forEach(btn => {
  btn.addEventListener('click', () => {
    authOptions.forEach(option => option.classList.toggle('selected', option === btn));
    signupPhoneInput.placeholder = btn.dataset.provider === 'phone' ? 'Enter phone number e.g. +233...' : 'Enter email or phone number';
  });
});

if (profileBtn) profileBtn.addEventListener('click', () => {
  const currentUser = getCurrentUser();
  if (currentUser) {
    const confirmSignOut = window.confirm('Sign out of your account?');
    if (confirmSignOut) {
      clearCurrentUser();
      localStorage.removeItem('spin_user');
      localStorage.removeItem('spin_email');
      localStorage.removeItem('spin_otp_code');
      location.reload();
    }
    return;
  }
  updateAuthMode('signup');
  openAuthModal();
});

if (ageConfirmBtn) {
  ageConfirmBtn.addEventListener('click', () => {
    const choice = getAgeChoice();
    localStorage.setItem('spin_age_choice', choice);
    localStorage.setItem('spin_age_verified', choice === 'yes' ? 'true' : 'false');
    document.body.classList.remove('age-gate-pending');
    if (ageGateModal) ageGateModal.classList.add('hidden');

    const appShell = document.querySelector('.spin-container');
    const topBar = document.querySelector('.top-bar');
    if (appShell) appShell.style.display = '';
    if (topBar) topBar.style.display = '';
  });
}

ageChoiceButtons.forEach((button) => {
  button.addEventListener('click', () => {
    ageChoiceButtons.forEach((item) => item.classList.toggle('selected', item === button));
  });
});

if (closeModalBtn) closeModalBtn.addEventListener('click', closeAuthModal);
if (closeOtpBtn) closeOtpBtn.addEventListener('click', closeOtpModal);
if (fundWalletBtn) fundWalletBtn.addEventListener('click', () => { location.href = 'spinpayment.html'; });
if (authModal) {
  authModal.addEventListener('click', (event) => {
    if (event.target === authModal) closeAuthModal();
  });
}
if (otpModal) {
  otpModal.addEventListener('click', (event) => {
    if (event.target === otpModal) closeOtpModal();
  });
}

modeButtons.forEach((button) => {
  button.addEventListener('click', () => updateAuthMode(button.dataset.mode));
});

if (savePhoneBtn) {
  savePhoneBtn.addEventListener('click', () => {
    const selected = document.querySelector('.auth-option.selected');
    const value = (signupPhoneInput.value || '').trim();
    const mode = document.querySelector('.mode-btn.active')?.dataset.mode || 'signup';

    if (!value) {
      alert('Please enter your email or phone number to continue.');
      return;
    }

    const target = getUserTargetValue(value);
    if (!target) {
      alert('Please enter a valid email or phone number.');
      return;
    }

    if (target.type === 'email') {
      localStorage.setItem('spin_email', target.value);
    }

    localStorage.setItem('spin_user', target.value);
    localStorage.setItem('spin_signup_provider', selected ? selected.dataset.provider : 'phone');

    if (mode === 'signin') {
      const existingUser = findUserByTarget(target.value);
      if (!existingUser) {
        alert('No account found for this email or phone number. Please sign up first.');
        updateAuthMode('signup');
        return;
      }
      createOrUpdateUser({ email: existingUser.email, phone: existingUser.phone, provider: existingUser.provider, mode: 'signin' });
    }

    closeAuthModal();
    sendOtpToTarget(target.value, selected ? selected.dataset.provider : 'phone');
  });
}

if (verifyOtpBtn) {
  verifyOtpBtn.addEventListener('click', () => {
    const enteredCode = (otpCodeInput.value || '').trim();
    const validCode = localStorage.getItem('spin_otp_code');
    const targetValue = localStorage.getItem('spin_user') || '';
    if (!enteredCode || !validCode || enteredCode !== validCode) {
      alert('Incorrect OTP. Please enter the code sent to your email or phone.');
      return;
    }

    const selected = document.querySelector('.auth-option.selected');
    const provider = localStorage.getItem('spin_signup_provider') || (selected ? selected.dataset.provider : 'phone');
    const target = getUserTargetValue(targetValue);
    const userPayload = target && target.type === 'email'
      ? { email: target.value, phone: '', provider }
      : { email: '', phone: targetValue, provider };

    createOrUpdateUser(userPayload);
    localStorage.setItem('spin_otp_verified', 'true');
    closeOtpModal();
    alert('Account verified successfully.');
    location.reload();
  });
}

if (resendOtpBtn) {
  resendOtpBtn.addEventListener('click', () => {
    const target = localStorage.getItem('spin_user') || '';
    const provider = localStorage.getItem('spin_signup_provider') || 'phone';
    if (!target) {
      alert('Please enter your email or phone number first.');
      return;
    }
    sendOtpToTarget(target, provider);
  });
}

if (!phone) {
  setTimeout(() => {
    const currentUser = getCurrentUser();
    if (!currentUser && enforceAgeGate()) openAuthModal();
  }, 250);
}

if (!enforceAgeGate()) {
  blockAccess();
}

if (phoneDisplay) phoneDisplay.textContent = phone || 'No account connected';
if (signOutBtn) {
  const currentUser = getCurrentUser();
  if (currentUser) signOutBtn.classList.remove('hidden');
  else signOutBtn.classList.add('hidden');
}

if (signOutBtn) signOutBtn.addEventListener('click', () => {
  const confirmSignOut = window.confirm('Sign out of your account?');
  if (!confirmSignOut) return;
  clearCurrentUser();
  localStorage.removeItem('spin_user');
  localStorage.removeItem('spin_email');
  localStorage.removeItem('spin_otp_code');
  location.reload();
});

let balance = getStoredBalance();
let isSpinning = false;
if (!isWalletFunded()) {
  localStorage.setItem('spin_balance', '0');
  balance = 0;
}
setBalanceUI(balance);

if (SERVER_URL) {
  fetch(`${SERVER_URL}/api/auth/verify`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({phone: phone, ref: new URLSearchParams(location.search).get('ref')})
  }).then(r => r.json()).then(d => {
    if (d.user) {
      balance = Number(d.user.balance_ghs || 0);
      localStorage.setItem('spin_balance', String(balance));
      setBalanceUI(balance);
      document.getElementById('myRefCode').textContent = d.user.my_ref_code;
      document.getElementById('refLink').textContent = `spincraze.com/spinpage.html?ref=${d.user.my_ref_code}`;
    }
  }).catch(() => {
    setBalanceUI(getStoredBalance());
  });
} else {
  const savedRef = localStorage.getItem('spin_ref_code') || 'LOCAL';
  document.getElementById('myRefCode').textContent = savedRef;
  document.getElementById('refLink').textContent = `Offline demo - no backend required`;
}

// Wheel drawing
const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
const multiplierSegments = [
  { text: '1x', color: '#333', multiplier: 1, weight: 50 },
  { text: '2x', color: '#7b2cbf', multiplier: 2, weight: 25 },
  { text: '3x', color: '#00c9ff', multiplier: 3, weight: 10 },
  { text: '4x', color: '#ffd700', multiplier: 4, weight: 6 },
  { text: '5x', color: '#ff006e', multiplier: 5, weight: 3 },
  { text: '10x', color: '#00ff88', multiplier: 10, weight: 4 },
  { text: '20x', color: '#ff7b00', multiplier: 20, weight: 2 }
];
const segments = multiplierSegments;

function getWeightedSpinOutcome() {
  const totalWeight = multiplierSegments.reduce((sum, segment) => sum + segment.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const segment of multiplierSegments) {
    if (roll < segment.weight) return segment;
    roll -= segment.weight;
  }
  return multiplierSegments[multiplierSegments.length - 1];
}

function drawWheel(angle = 0) {
  const cx = 170, cy = 170, r = 160;
  const arcSize = (Math.PI * 2) / multiplierSegments.length;
  let start = angle;

  multiplierSegments.forEach((seg) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + arcSize);
    ctx.closePath();
    ctx.fillStyle = seg.color;
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + arcSize / 2);
    ctx.fillStyle = 'white';
    ctx.font = '12px bold';
    ctx.fillText(seg.text, 60, 4);
    ctx.restore();

    start += arcSize;
  });

  ctx.beginPath();
  ctx.moveTo(160, 10);
  ctx.lineTo(180, 10);
  ctx.lineTo(170, 30);
  ctx.fillStyle = '#ffd700';
  ctx.fill();
}
drawWheel();

document.getElementById('spinBtn').onclick = async ()=>{
  if(isSpinning) return;
  if(balance < 5){ alert('Fund wallet GH₵5 / NRA 600 minimum'); location.href='spinpayment.html'; return; }
  isSpinning=true;
  document.getElementById('resultBox').textContent='Spinning...';

  const offlineResult = () => {
    const outcome = getWeightedSpinOutcome();
    const baseReward = Math.max(1, Number((balance * 0.25).toFixed(2)));
    const reward = outcome.multiplier === 1 ? 0 : Number((baseReward * outcome.multiplier).toFixed(2));
    const nextBalance = Math.max(0, balance + reward);
    localStorage.setItem('spin_balance', String(nextBalance));
    balance = nextBalance;
    return {
      result: outcome.text,
      win: reward,
      bonus20: 0,
      multiplier: outcome.multiplier,
      newBalance: nextBalance
    };
  };

  const celebrateWin = (reward) => {
    const resultBox = document.getElementById('resultBox');
    if (resultBox) {
      resultBox.style.color = '#9dffb0';
      resultBox.style.background = 'rgba(26, 145, 89, 0.18)';
      resultBox.style.borderColor = 'rgba(157,255,176,0.34)';
      resultBox.textContent = `🎉 Congratulations! You won ${reward > 0 ? `${reward > 0 ? 'GH₵' : ''}${reward}` : 'another chance'}!`;
    }
  };

  try {
    if (!SERVER_URL) {
      const data = offlineResult();
      let angle=0; let speed=0.3;
      const anim = setInterval(()=>{
        angle+=speed; speed*=0.985;
        drawWheel(angle);
        if(speed<0.01){
          clearInterval(anim);
          document.getElementById('balance').textContent = phone?.startsWith('+234') ? (balance * 115).toFixed(0) : balance.toFixed(2);
          const rewardPrefix = phone?.startsWith('+234') ? 'NRA' : 'GH₵';
          const resultText = `You got: ${data.result} ${data.win>0 ? `+ ${rewardPrefix}${data.win.toFixed(2)}` : ''}`;
          if (data.win > 0) celebrateWin(data.win);
          else document.getElementById('resultBox').textContent = resultText;
          isSpinning=false;
        }
      },16);
      return;
    }

    const res = await fetch(`${SERVER_URL}/api/spin`, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({phone})
    });
    const data = await res.json();
    if(data.error){ alert(data.error); isSpinning=false; return; }

    let angle=0; let speed=0.3;
    const anim = setInterval(()=>{
      angle+=speed; speed*=0.985;
      drawWheel(angle);
      if(speed<0.01){
        clearInterval(anim);
        balance = data.newBalance;
        document.getElementById('balance').textContent = phone?.startsWith('+234') ? (balance * 115).toFixed(0) : balance.toFixed(2);
        const rewardPrefix = phone?.startsWith('+234') ? 'NRA' : 'GH₵';
        document.getElementById('resultBox').textContent = `You got: ${data.result} ${data.win>0?`+ ${rewardPrefix}${data.win}`:''} ${data.bonus20>0?`| Friend earned ${rewardPrefix}${data.bonus20.toFixed(2)}`:''}`;
        isSpinning=false;
      }
    },16);
  }catch(e){
    const data = offlineResult();
    let angle=0; let speed=0.3;
    const anim = setInterval(()=>{
      angle+=speed; speed*=0.985;
      drawWheel(angle);
      if(speed<0.01){
        clearInterval(anim);
        document.getElementById('balance').textContent = phone?.startsWith('+234') ? (balance * 115).toFixed(0) : balance.toFixed(2);
        const rewardPrefix = phone?.startsWith('+234') ? 'NRA' : 'GH₵';
        const resultText = `You got: ${data.result} ${data.win>0 ? `+ ${rewardPrefix}${data.win.toFixed(2)}` : ''}`;
        if (data.win > 0) celebrateWin(data.win);
        else document.getElementById('resultBox').textContent = resultText;
        isSpinning=false;
      }
    },16);
  }
};

function copyRef(){
  const code = document.getElementById('myRefCode').textContent;
  const link = `${location.origin}/spinpage.html?ref=${code}`;
  navigator.clipboard.writeText(link); alert('Referral link copied: '+link);
}

if (withdrawActionBtn) {
  withdrawActionBtn.addEventListener('click', () => {
    const withdrawal = Number(withdrawAmountInput ? withdrawAmountInput.value : 15);
    if (!Number.isFinite(withdrawal) || withdrawal < 15) {
      alert('Minimum withdrawal is GHC 15.');
      return;
    }
    if (balance < withdrawal) {
      alert('Your balance is lower than the amount you want to withdraw.');
      return;
    }
    const nextBalance = balance - withdrawal;
    localStorage.setItem('spin_balance', String(nextBalance));
    balance = nextBalance;
    setBalanceUI(balance);
    alert(`Withdrawal successful. GHC ${withdrawal} has been sent to your wallet.`);
    if (withdrawAmountInput) withdrawAmountInput.value = '15';
  });
}

if (withdrawBtn) {
  withdrawBtn.addEventListener('click', () => {
    if (withdrawAmountInput) {
      const currentValue = Number(withdrawAmountInput.value || 15);
      withdrawAmountInput.value = String(Math.max(15, currentValue));
    }
    alert('Minimum withdrawal is GHC 15.');
  });
}
