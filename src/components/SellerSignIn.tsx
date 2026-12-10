import React from 'react';
import type { User } from '../types';
import { AuthPanel } from './AuthPanel';

/** Sign in before sending a product (dark style for the entrance). */
export const SellerSignIn: React.FC<{ onSignedIn: (u: User) => void }> = ({ onSignedIn }) => (
  <div className="px-5 py-6">
    <AuthPanel tone="dark" title="Sign in to sell your product" subtitle="So we can keep you updated about your product and its orders." onSignedIn={onSignedIn} />
  </div>
);
