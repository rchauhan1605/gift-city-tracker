// lib/userIdentity.js
/**
 * Frontend identity management for Gift City Fund Tracker.
 * Manages user session state in localStorage.
 */

// Check if user is returning (has email in localStorage)
export const getStoredUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const user = localStorage.getItem('gcf_user');
    return user ? JSON.parse(user) : null;
  } catch (err) {
    console.error('Error parsing stored user:', err);
    return null;
  }
};

// Store user after verification
export const storeUser = (userData) => {
  if (typeof window === 'undefined') return;
  const userObj = {
    email: userData.email,
    name: userData.display_name || userData.name || 'Investor',
    id: userData.id,
    verifiedAt: Date.now()
  };
  localStorage.setItem('gcf_user', JSON.stringify(userObj));
  localStorage.setItem('gcf_lead_captured', 'true');
  return userObj;
};

// Check if user needs re-verification (if last login more than 30 days ago)
export const needsReVerification = (user) => {
  if (!user?.verifiedAt) return true;
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  return Date.now() - user.verifiedAt > thirtyDays;
};

// Clear user (logout)
export const clearUser = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('gcf_user');
  localStorage.removeItem('gcf_lead_captured');
  localStorage.removeItem('gcf_lead_dismissed');
};
