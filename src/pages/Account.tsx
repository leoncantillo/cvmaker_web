import type { ReactElement } from 'react';
import DeleteAccount from '../components/DeleteAccount';
import NoPremiumNotice from '../components/NoPremiumNotice';
import { useAuth } from '../context/useAuth';
import ProfilePage from './Profile';

/** The profile fills the CVs of the account, so it is only useful with premium. */
export default function AccountPage(): ReactElement | null {
  const { user } = useAuth();
  if (!user) return null;
  if (user.plan.isPremium) return <ProfilePage />;
  return (
    <div className="dashboard-container">
      <h2>Mi cuenta</h2>
      <p>Cuenta: <strong>{user.email}</strong></p>
      <NoPremiumNotice plan={user.plan} />
      <DeleteAccount />
    </div>
  );
}
