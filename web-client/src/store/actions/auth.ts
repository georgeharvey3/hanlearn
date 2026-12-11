import * as Sentry from '@sentry/react';
import { reportError } from '../../services/errorReporting';
import * as actionTypes from './actionTypes';
import {
  AuthStartAction,
  AuthSuccessAction,
  AuthFailAction,
  AuthLogoutAction,
  AuthInitializedAction,
  RegisterSuccessAction,
  OpenAuthModalAction,
  CloseAuthModalAction,
  SetAuthModalModeAction,
  PasswordResetSentAction,
  AppThunk,
} from '../../types/actions';
import {
  loginUser,
  registerUser,
  logoutUser,
  signInWithGoogle,
  subscribeToAuthChanges,
  resetPassword,
} from '../../firebase/auth';
import { FirebaseError } from 'firebase/app';
import { showNotification } from './notifications';

export const authStart = (): AuthStartAction => {
  return {
    type: actionTypes.AUTH_START,
  };
};

export const authSuccess = (userId: string): AuthSuccessAction => {
  return {
    type: actionTypes.AUTH_SUCCESS,
    userId: userId,
  };
};

export const registerSuccess = (): RegisterSuccessAction => {
  return {
    type: actionTypes.REGISTER_SUCCESS,
  };
};

export const authFail = (error: string): AuthFailAction => {
  return {
    type: actionTypes.AUTH_FAIL,
    error: error,
  };
};

export const authInitialized = (): AuthInitializedAction => {
  return {
    type: actionTypes.AUTH_INITIALIZED,
  };
};

export const openAuthModal = (
  mode: 'login' | 'register' | 'forgot-password' = 'login',
): OpenAuthModalAction => ({
  type: actionTypes.OPEN_AUTH_MODAL,
  mode,
});

export const closeAuthModal = (): CloseAuthModalAction => ({
  type: actionTypes.CLOSE_AUTH_MODAL,
});

export const setAuthModalMode = (
  mode: 'login' | 'register' | 'forgot-password',
): SetAuthModalModeAction => ({
  type: actionTypes.SET_AUTH_MODAL_MODE,
  mode,
});

export const sendPasswordReset = (email: string): AppThunk => {
  return async (dispatch) => {
    dispatch(authStart());
    try {
      await resetPassword(email);
      dispatch({ type: actionTypes.PASSWORD_RESET_SENT } as PasswordResetSentAction);
      dispatch(showNotification('Password reset email sent'));
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        const code = (error as FirebaseError).code;
        // Prevent email enumeration: show success even if user not found
        if (code === 'auth/user-not-found') {
          dispatch({ type: actionTypes.PASSWORD_RESET_SENT } as PasswordResetSentAction);
        } else {
          dispatch(authFail(getErrorMessage(error as FirebaseError)));
        }
      } else {
        dispatch(authFail('Failed to send reset email'));
      }
      reportUnexpectedAuthError(error);
    }
  };
};

export const logout = (): AppThunk => {
  return async (dispatch) => {
    try {
      await logoutUser();
      dispatch({
        type: actionTypes.AUTH_LOGOUT,
      } as AuthLogoutAction);
    } catch (error) {
      console.error('Logout error:', error);
      reportError(error, { feature: 'auth' });
      // Still dispatch logout even if Firebase call fails
      dispatch({
        type: actionTypes.AUTH_LOGOUT,
      } as AuthLogoutAction);
    }
  };
};

const KNOWN_AUTH_ERROR_CODES = new Set<string>([
  'auth/email-already-in-use',
  'auth/invalid-email',
  'auth/operation-not-allowed',
  'auth/weak-password',
  'auth/user-disabled',
  'auth/user-not-found',
  'auth/wrong-password',
  'auth/invalid-credential',
  'auth/too-many-requests',
  'auth/popup-blocked',
  'auth/account-exists-with-different-credential',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
]);

// Only unanticipated failures (unknown Firebase codes, or non-Firebase errors
// like network / SDK bugs) are sent to Sentry. Expected user-input errors
// (wrong-password, email-in-use, popup-closed, etc.) are user flow noise.
const reportUnexpectedAuthError = (error: unknown): void => {
  if (error instanceof Error && 'code' in error) {
    const code = (error as FirebaseError).code;
    if (!KNOWN_AUTH_ERROR_CODES.has(code)) {
      reportError(error, { feature: 'auth' });
    }
    return;
  }
  reportError(error, { feature: 'auth' });
};

/**
 * Convert Firebase error codes to user-friendly messages
 */
const getErrorMessage = (error: FirebaseError): string => {
  switch (error.code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered';
    case 'auth/invalid-email':
      return 'Invalid email address';
    case 'auth/operation-not-allowed':
      return 'Email/password accounts are not enabled';
    case 'auth/weak-password':
      return 'Password is too weak';
    case 'auth/user-disabled':
      return 'This account has been disabled';
    case 'auth/user-not-found':
      return 'No account found with this email';
    case 'auth/wrong-password':
      return 'Invalid password';
    case 'auth/invalid-credential':
      return 'Invalid email or password';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later';
    case 'auth/popup-blocked':
      return 'Please allow popups for this site to sign in with Google';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email. Please sign in with email/password';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    default:
      return error.message || 'An error occurred';
  }
};

export const auth = (email: string, password: string): AppThunk => {
  return async (dispatch) => {
    dispatch(authStart());
    try {
      const user = await loginUser(email, password);
      dispatch(authSuccess(user.uid));
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        dispatch(authFail(getErrorMessage(error as FirebaseError)));
      } else {
        dispatch(authFail('Login failed'));
      }
      reportUnexpectedAuthError(error);
    }
  };
};

export const register = (email: string, password: string): AppThunk => {
  return async (dispatch) => {
    dispatch(authStart());
    try {
      const user = await registerUser(email, password);
      dispatch(authSuccess(user.uid));
      dispatch(registerSuccess());
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        dispatch(authFail(getErrorMessage(error as FirebaseError)));
      } else {
        dispatch(authFail('Registration failed'));
      }
      reportUnexpectedAuthError(error);
    }
  };
};

export const googleSignIn = (): AppThunk => {
  return async (dispatch) => {
    dispatch(authStart());
    try {
      const user = await signInWithGoogle();
      dispatch(authSuccess(user.uid));
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        const message = getErrorMessage(error as FirebaseError);
        if (message) {
          dispatch(authFail(message));
        } else {
          dispatch(authFail(''));
        }
      } else {
        dispatch(authFail('Google sign-in failed'));
      }
      reportUnexpectedAuthError(error);
    }
  };
};

/**
 * Initialize auth state listener.
 * This should be called once when the app starts.
 * Firebase will automatically restore the session if the user was previously logged in.
 */
export const initAuthListener = (): AppThunk => {
  return (dispatch) => {
    subscribeToAuthChanges((user) => {
      if (user) {
        Sentry.setUser({ id: user.uid });
        dispatch(authSuccess(user.uid));
      } else {
        Sentry.setUser(null);
        dispatch(authInitialized());
      }
    });
  };
};

/**
 * @deprecated Use initAuthListener instead.
 * Kept for backwards compatibility during migration.
 */
export const authCheckState = (): AppThunk => {
  return (dispatch) => {
    dispatch(initAuthListener());
  };
};
